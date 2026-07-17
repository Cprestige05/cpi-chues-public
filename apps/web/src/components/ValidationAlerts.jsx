
import React from 'react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FileWarning, AlertOctagon, XOctagon } from 'lucide-react';

const ValidationAlerts = ({ inscription }) => {
  if (!inscription) return null;

  const hasMissingDocs = !!inscription.documents_manquants;
  const hasBlocks = !!inscription.blocages;
  const isRejected = !!inscription.raison_rejet;

  if (!hasMissingDocs && !hasBlocks && !isRejected) {
    return null;
  }

  return (
    <div className="space-y-4 mb-6">
      
      {isRejected && (
        <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive">
          <XOctagon className="h-5 w-5" />
          <AlertTitle className="text-lg font-bold">Dossier Rejeté</AlertTitle>
          <AlertDescription className="mt-2 text-sm font-medium leading-relaxed whitespace-pre-line">
            {inscription.raison_rejet}
          </AlertDescription>
        </Alert>
      )}

      {hasBlocks && !isRejected && (
        <Alert className="bg-amber-50 border-amber-200 text-amber-800">
          <AlertOctagon className="h-5 w-5 text-amber-600" />
          <AlertTitle className="text-lg font-bold text-amber-800">Blocage détecté</AlertTitle>
          <AlertDescription className="mt-2 text-sm font-medium leading-relaxed whitespace-pre-line text-amber-700">
            {inscription.blocages}
          </AlertDescription>
        </Alert>
      )}

      {hasMissingDocs && !isRejected && (
        <Alert className="bg-orange-50 border-orange-200 text-orange-800">
          <FileWarning className="h-5 w-5 text-orange-600" />
          <AlertTitle className="text-lg font-bold text-orange-800">Documents manquants</AlertTitle>
          <AlertDescription className="mt-2 text-sm font-medium leading-relaxed whitespace-pre-line text-orange-700">
            {inscription.documents_manquants}
          </AlertDescription>
        </Alert>
      )}

    </div>
  );
};

export default ValidationAlerts;
