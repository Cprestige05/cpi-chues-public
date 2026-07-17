import React from 'react';
import { motion } from 'framer-motion';
import { Bell, Info, CreditCard, FileText, AlertTriangle, ArrowRight } from 'lucide-react';

const RecentNotificationsBlock = ({ notifications }) => {
  const getIcon = (type) => {
    switch (type) {
      case 'payment': return <CreditCard className="text-success" size={20} />;
      case 'document': return <FileText className="text-info" size={20} />;
      case 'alert': return <AlertTriangle className="text-danger" size={20} />;
      default: return <Info className="text-primary" size={20} />;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="dashboard-card p-6 flex flex-col h-full"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-foreground m-0 flex items-center gap-2">
          <Bell size={24} className="text-primary" />
          Notifications récentes
        </h2>
      </div>

      <div className="flex-grow flex flex-col gap-4 mb-6">
        {!notifications || notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center h-full">
            <Bell size={48} className="text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">Aucune notification pour le moment.</p>
          </div>
        ) : (
          notifications.slice(0, 3).map((notif) => (
            <div key={notif.id} className="flex gap-4 p-4 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
              <div className="shrink-0 mt-1">
                {getIcon(notif.type)}
              </div>
              <div className="flex-grow">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="font-bold text-sm text-foreground">{notif.titre || notif.title}</h4>
                  {!notif.isRead && (
                    <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                      Nouveau
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                  {notif.message}
                </p>
                <p className="text-xs text-muted-foreground font-medium">
                  {new Date(notif.created).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <button className="text-primary font-bold text-sm flex items-center gap-1 hover:underline mt-auto self-start">
        Voir toutes les notifications <ArrowRight size={16} />
      </button>
    </motion.div>
  );
};

export default RecentNotificationsBlock;