import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Clock, CircleDashed } from 'lucide-react';

const ConstructionProgressBlock = ({ phases, updates }) => {
  // Build phases dynamically from updates if provided
  const defaultPhases = [
    { id: 1, name: 'Terrassement', status: 'completed', date: 'Mars 2025', progress: 100 },
    { id: 2, name: 'Fondations', status: 'completed', date: 'Avril 2025', progress: 100 },
    { id: 3, name: 'Gros œuvre', status: 'in_progress', date: 'En cours', progress: 60 },
    { id: 4, name: 'Finitions', status: 'pending', date: 'À venir', progress: 0 },
    { id: 5, name: 'Livraison', status: 'pending', date: 'Décembre 2025', progress: 0 },
  ];

  const dynamicPhases = updates && updates.length > 0
    ? updates.map((u, i) => ({
        id: u.id || i,
        name: u.etape || u.phase || `Étape ${i + 1}`,
        status: (u.pourcentage || u.progressPercent || 0) >= 100 ? 'completed' : 'in_progress',
        date: new Date(u.created).toLocaleDateString('fr-FR'),
        progress: u.pourcentage || u.progressPercent || 0
      }))
    : null;

  const displayPhases = phases || dynamicPhases || defaultPhases;

  const overallProgress = dynamicPhases
    ? Math.round(dynamicPhases.reduce((sum, p) => sum + p.progress, 0) / dynamicPhases.length)
    : 45;

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="text-success" size={24} />;
      case 'in_progress': return <CircleDashed className="text-info animate-spin-slow" size={24} />;
      default: return <Clock className="text-muted-foreground" size={24} />;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="dashboard-card p-6 md:p-8 mb-8"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <h2 className="text-2xl font-bold text-foreground m-0">Avancement de votre programme</h2>
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-muted-foreground">Progression globale</span>
          <span className="text-xl font-bold text-primary">{overallProgress}%</span>
        </div>
      </div>

      {/* Overall Progress Bar */}
      <div className="h-3 w-full bg-muted rounded-full overflow-hidden mb-10">
        <div 
          className="h-full bg-primary transition-all duration-1000" 
          style={{ width: `${overallProgress}%` }}
        ></div>
      </div>

      {/* Timeline */}
      <div className="relative border-l-2 border-muted ml-3 md:ml-4 space-y-8 mb-8">
        {displayPhases.map((phase, index) => (
          <div key={phase.id} className="relative pl-8">
            <div className="absolute -left-[13px] top-0 bg-card rounded-full">
              {getStatusIcon(phase.status)}
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className={`font-bold text-lg ${phase.status === 'pending' ? 'text-muted-foreground' : 'text-foreground'}`}>
                  {phase.name}
                </h4>
                <p className="text-sm text-muted-foreground">{phase.date}</p>
              </div>
              
              {phase.status === 'in_progress' && (
                <div className="w-full sm:w-32">
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-info">En cours</span>
                    <span>{phase.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-info" style={{ width: `${phase.progress}%` }}></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <button className="btn-outline w-full sm:w-auto flex items-center justify-center gap-2">
        Voir le journal de chantier <ArrowRight size={18} />
      </button>
    </motion.div>
  );
};

export default ConstructionProgressBlock;