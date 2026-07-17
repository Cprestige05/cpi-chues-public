import React from 'react';
import { motion } from 'framer-motion';

const WelcomeBlock = ({ user, registration }) => {
  const firstName = user?.name?.split(' ')[0] || user?.firstName || 'Client';
  
  const getStatusConfig = (status) => {
    switch (status) {
      case 'Nouveau':
        return { label: 'Dossier reçu', color: 'bg-warning text-warning-foreground', dot: '🟡' };
      case 'En traitement':
        return { label: 'En cours de traitement', color: 'bg-warning text-warning-foreground', dot: '🟡' };
      case 'Pré-approuvé':
        return { label: 'Pré-approuvé par CPI', color: 'bg-success text-success-foreground', dot: '🟢' };
      case 'Accord CBAO':
        return { label: 'Accord bancaire obtenu', color: 'bg-success text-success-foreground', dot: '🟢' };
      case 'Signé':
        return { label: 'Contrat signé', color: 'bg-success text-success-foreground', dot: '🟢' };
      case 'Commande créée':
        return { label: 'Commande en cours', color: 'bg-info text-info-foreground', dot: '🔵' };
      case 'Construction en cours':
        return { label: 'Construction en cours', color: 'bg-info text-info-foreground', dot: '🔵' };
      case 'Rejeté':
        return { label: 'Dossier rejeté', color: 'bg-danger text-danger-foreground', dot: '🔴' };
      default:
        return { label: 'En cours de traitement', color: 'bg-warning text-warning-foreground', dot: '🟡' };
    }
  };

  const statusConfig = getStatusConfig(registration?.status);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="dashboard-card p-6 md:p-8 mb-8"
    >
      <h1 className="text-2xl md:text-3xl font-bold mb-2 text-foreground">
        Bonjour {firstName} 👋
      </h1>
      <p className="text-muted-foreground text-lg mb-6">
        Voici l'état de votre dossier aujourd'hui
      </p>
      
      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm shadow-sm border border-border bg-secondary text-secondary-foreground">
        <span>{statusConfig.dot}</span>
        <span>{statusConfig.label}</span>
      </div>
    </motion.div>
  );
};

export default WelcomeBlock;