import React from 'react';
import { motion } from 'framer-motion';
import { Home, Key, Banknote, Calendar } from 'lucide-react';

const SummaryGrid = ({ registration, program }) => {
  // Mock calculations for demonstration
  const totalPaid = 1500000;
  const totalDue = program?.price || 4000000;
  const progressPercent = Math.min(Math.round((totalPaid / totalDue) * 100), 100);
  
  const nextDueDate = new Date();
  nextDueDate.setDate(nextDueDate.getDate() + 5); // Mock 5 days from now
  const daysRemaining = Math.ceil((nextDueDate - new Date()) / (1000 * 60 * 60 * 24));
  
  const getDaysBadge = (days) => {
    if (days < 0) return <span className="text-xs font-bold px-2 py-1 rounded bg-danger/10 text-danger">En retard</span>;
    if (days <= 7) return <span className="text-xs font-bold px-2 py-1 rounded bg-warning/10 text-warning">J-{days}</span>;
    return <span className="text-xs font-bold px-2 py-1 rounded bg-success/10 text-success">Dans {days}j</span>;
  };

  const cards = [
    {
      id: 1,
      icon: <Home size={24} className="text-primary" />,
      label: 'Mon programme',
      value: program?.titre || registration?.program || 'Non assigné',
      subvalue: program?.localisation || program?.region || registration?.region || 'En attente d\'affectation'
    },
    {
      id: 2,
      icon: <Key size={24} className="text-primary" />,
      label: 'Mon bien',
      value: registration?.propertyType || 'En cours',
      subvalue: 'Attribution en cours'
    },
    {
      id: 3,
      icon: <Banknote size={24} className="text-primary" />,
      label: 'Total versé',
      value: `${totalPaid.toLocaleString('fr-FR')} XOF`,
      subvalue: `Solde restant: ${(totalDue - totalPaid).toLocaleString('fr-FR')} XOF`,
      progress: progressPercent
    },
    {
      id: 4,
      icon: <Calendar size={24} className="text-primary" />,
      label: 'Prochaine échéance',
      value: nextDueDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
      subvalue: '150 000 XOF',
      badge: getDaysBadge(daysRemaining)
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      {cards.map((card, index) => (
        <motion.div
          key={card.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="dashboard-card p-6 flex flex-col"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              {card.icon}
            </div>
            {card.badge && <div>{card.badge}</div>}
          </div>
          
          <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-1">
            {card.label}
          </p>
          <h3 className="text-xl font-bold text-foreground mb-1 truncate">
            {card.value}
          </h3>
          <p className="text-sm text-muted-foreground">
            {card.subvalue}
          </p>
          
          {card.progress !== undefined && (
            <div className="mt-4">
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-primary">{card.progress}% payé</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary transition-all duration-1000" 
                  style={{ width: `${card.progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
};

export default SummaryGrid;