
import React from 'react';
import { Check, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

/**
 * STAGES — aligned with official 18 statuses (project_rules.md)
 * Each stage uses a `triggers` array covering both old and new status values
 * to maintain backward compatibility with existing PocketBase records.
 *
 * Official statuses: Prospect → Réservation initiée → Documents manquants →
 * Dossier complet → Dossier vérifié par CPI → Dossier déposé à la CBAO →
 * En analyse bancaire → Financement validé → Premier décaissement reçu →
 * Deuxième décaissement reçu → Troisième décaissement reçu →
 * Paiement complet reçu → Terrain attribué → Chantier démarré →
 * Gros œuvre terminé → Second œuvre terminé → Livraison programmée → Livré
 */
const STAGES = [
  {
    id: 'inscription',
    label: 'Inscription',
    triggers: [
      // New official statuses
      'Prospect', 'Réservation initiée',
      // Old/legacy statuses
      'Nouveau',
    ],
    dateField: 'date_inscription',
  },
  {
    id: 'dossier',
    label: 'Dossier',
    triggers: [
      'Documents manquants', 'Dossier complet',
      // Legacy
      'En traitement',
    ],
    dateField: 'date_traitement',
  },
  {
    id: 'verification',
    label: 'Vérification CPI',
    triggers: [
      'Dossier vérifié par CPI', 'Dossier déposé à la CBAO',
      // Legacy
      'Pré-approuvé',
    ],
    dateField: 'date_approbation',
  },
  {
    id: 'financement',
    label: 'Financement CBAO',
    triggers: [
      'En analyse bancaire', 'Financement validé',
      // Legacy
      'Accord CBAO', 'Contrat signé — documents déposés',
    ],
    dateField: 'date_cbao',
  },
  {
    id: 'decaissement',
    label: 'Décaissements',
    triggers: [
      'Premier décaissement reçu', 'Deuxième décaissement reçu',
      'Troisième décaissement reçu', 'Paiement complet reçu',
      'Terrain attribué',
      // Legacy
      'Signé', 'Virement reçu — en vérification',
    ],
    dateField: 'date_signature',
  },
  {
    id: 'chantier',
    label: 'Livraison',
    triggers: [
      'Chantier démarré', 'Gros œuvre terminé', 'Second œuvre terminé',
      'Livraison programmée', 'Livré',
      // Legacy
      'Construction en cours', 'Commande créée',
    ],
    dateField: 'date_chantier',
  },
];

const DossierTimeline = ({ registration, loading }) => {
  if (loading) {
    return (
      <div className="bg-card rounded-2xl border p-6 shadow-sm w-full flex items-center justify-center min-h-[120px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary opacity-50" />
      </div>
    );
  }

  if (!registration) {
    return null;
  }

  const currentStatus = registration.status || 'Nouveau';
  
  // Find the highest matching stage index based on the triggers
  let currentIndex = 0;
  const foundIndex = STAGES.findIndex(s => s.triggers.includes(currentStatus));
  if (foundIndex !== -1) {
    currentIndex = foundIndex;
  }

  return (
    <div className="bg-card rounded-2xl border p-6 shadow-sm w-full overflow-x-auto">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between min-w-[700px] md:min-w-0">
        {STAGES.map((stage, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          
          // Date formatting logic using the specific fields requested
          const dateVal = registration[stage.dateField];
          let displayDate = 'À venir';
          
          if (dateVal) {
            displayDate = format(new Date(dateVal), 'd MMM yyyy', { locale: fr });
          } else if (idx === 0 && registration.created) {
            displayDate = format(new Date(registration.created), 'd MMM yyyy', { locale: fr });
          } else if (isCurrent) {
            displayDate = 'En cours';
          }

          return (
            <div key={stage.id} className="relative flex flex-row md:flex-col items-start md:items-center flex-1 w-full group">
              {/* Connector Line (Desktop) */}
              {idx < STAGES.length - 1 && (
                <div className={`hidden md:block absolute top-4 left-[50%] w-full h-1 ${isCompleted ? 'bg-primary' : 'bg-border'}`} />
              )}
              {/* Connector Line (Mobile) */}
              {idx < STAGES.length - 1 && (
                <div className={`md:hidden absolute left-4 top-8 w-1 h-full ${isCompleted ? 'bg-primary' : 'bg-border'}`} />
              )}

              {/* Circle */}
              <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 mb-2 transition-all duration-300 
                ${isCompleted ? 'bg-primary border-primary text-white' : 
                  isCurrent ? 'bg-primary border-primary text-white animate-pulse-glow' : 
                  'bg-card border-border text-muted-foreground'}`}
              >
                {isCompleted ? <Check size={16} strokeWidth={3} /> : <span className="text-xs font-bold">{idx + 1}</span>}
              </div>

              {/* Text */}
              <div className="ml-4 md:ml-0 md:text-center md:absolute md:top-12 md:left-1/2 md:-translate-x-1/2 w-32 pb-6 md:pb-0">
                <p className={`text-sm font-bold ${isCurrent ? 'text-primary' : isCompleted ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {stage.label}
                </p>
                <p className="text-xs text-muted-foreground mt-1 capitalize">
                  {displayDate}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DossierTimeline;
