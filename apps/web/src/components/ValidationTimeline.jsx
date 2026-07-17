
import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, XCircle, Circle } from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

const ValidationTimeline = ({ inscription }) => {
  if (!inscription) return null;

  const isRejected = !!inscription.raison_rejet;
  const isBlocked = !!inscription.blocages || !!inscription.documents_manquants;

  const stages = [
    {
      id: 'recu',
      label: 'Reçu',
      date: inscription.date_recu || inscription.created,
      isCompleted: true,
      isCurrent: false,
      isError: false,
      isWarning: false
    },
    {
      id: 'etudie',
      label: 'Étudié',
      date: inscription.date_etudie,
      isCompleted: !!inscription.date_etudie && !isRejected,
      isCurrent: !inscription.date_etudie && !isRejected && !isBlocked,
      isError: isRejected && !inscription.date_etudie,
      isWarning: false
    },
    {
      id: 'accorde',
      label: 'Accordé',
      date: inscription.date_accorde,
      isCompleted: !!inscription.date_accorde && !isRejected,
      isCurrent: inscription.date_etudie && !inscription.date_accorde && !isRejected && !isBlocked,
      isError: isRejected && inscription.date_etudie && !inscription.date_accorde,
      isWarning: inscription.date_etudie && !inscription.date_accorde && isBlocked
    },
    {
      id: 'signe',
      label: 'Signé',
      date: inscription.date_signe,
      isCompleted: !!inscription.date_signe,
      isCurrent: inscription.date_accorde && !inscription.date_signe && !isRejected,
      isError: isRejected && inscription.date_accorde && !inscription.date_signe,
      isWarning: false
    }
  ];

  const getIcon = (stage) => {
    if (stage.isError) return <XCircle className="text-destructive w-8 h-8 bg-background rounded-full" />;
    if (stage.isWarning) return <AlertTriangle className="text-amber-500 w-8 h-8 bg-background rounded-full" />;
    if (stage.isCompleted) return <CheckCircle2 className="text-emerald-500 w-8 h-8 bg-background rounded-full" />;
    if (stage.isCurrent) return <Clock className="text-blue-500 w-8 h-8 bg-background rounded-full" />;
    return <Circle className="text-muted-foreground/30 w-8 h-8 bg-background rounded-full" />;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      return format(parseISO(dateStr), 'dd/MM/yyyy HH:mm', { locale: fr });
    } catch (e) {
      return '';
    }
  };

  return (
    <Card className="border-border shadow-sm overflow-hidden mb-6">
      <CardContent className="p-6 md:p-8">
        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6 md:gap-0">
          
          {/* Connector Line (Desktop) */}
          <div className="hidden md:block absolute top-4 left-[5%] right-[5%] h-[2px] bg-muted-foreground/20 z-0" />
          
          {/* Connector Line (Mobile) */}
          <div className="md:hidden absolute left-[15px] top-[24px] bottom-[24px] w-[2px] bg-muted-foreground/20 z-0" />

          {stages.map((stage, index) => (
            <div key={stage.id} className="relative z-10 flex md:flex-col items-center md:items-center gap-4 md:gap-3 w-full md:w-1/4 text-left md:text-center">
              
              <div className="relative shrink-0">
                {getIcon(stage)}
                {/* Active pulse effect for current stage */}
                {stage.isCurrent && (
                  <div className="absolute inset-0 rounded-full border-2 border-blue-500 animate-ping opacity-20" />
                )}
              </div>

              <div className="flex-1 md:w-full">
                <p className={`font-bold ${
                  stage.isError ? 'text-destructive' : 
                  stage.isWarning ? 'text-amber-600' :
                  stage.isCompleted ? 'text-emerald-700' :
                  stage.isCurrent ? 'text-blue-700' : 'text-muted-foreground'
                }`}>
                  {stage.label}
                </p>
                {stage.date && (
                  <p className="text-xs text-muted-foreground font-medium mt-0.5">
                    {formatDate(stage.date)}
                  </p>
                )}
                {!stage.date && stage.isCurrent && (
                  <p className="text-xs text-blue-500 font-medium mt-0.5 animate-pulse">
                    En cours...
                  </p>
                )}
                {!stage.date && stage.isWarning && (
                  <p className="text-xs text-amber-600 font-medium mt-0.5">
                    Action requise
                  </p>
                )}
              </div>
            </div>
          ))}

        </div>
      </CardContent>
    </Card>
  );
};

export default ValidationTimeline;
