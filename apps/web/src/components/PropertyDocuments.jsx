
import React from 'react';
import { FileText, Download, FileSignature, Map } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';

const PropertyDocuments = ({ order }) => {
  
  const getFileUrl = (filename) => {
    if (!order || !filename) return null;
    return pb.files.getUrl(order, filename);
  };

  const conventionUrl = getFileUrl(order?.convention_signee_url);
  const planUrl = getFileUrl(order?.plan_2d);
  const cgvUrl = '/documents/conditions-generales-vente.pdf'; // Static fallback

  return (
    <div className="space-y-3">
      {conventionUrl ? (
        <a href={conventionUrl} target="_blank" rel="noopener noreferrer" className="doc-button group">
          <div className="flex items-center gap-3">
            <div className="doc-button-icon"><FileSignature size={20} /></div>
            <div className="text-left">
              <p className="font-bold text-sm text-foreground">Convention signée</p>
              <p className="text-xs text-muted-foreground">Document contractuel</p>
            </div>
          </div>
          <Download size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
        </a>
      ) : (
        <div className="doc-button opacity-50 cursor-not-allowed">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-muted text-muted-foreground"><FileSignature size={20} /></div>
            <div className="text-left">
              <p className="font-bold text-sm text-muted-foreground">Convention signée</p>
              <p className="text-xs text-muted-foreground">Non disponible</p>
            </div>
          </div>
        </div>
      )}

      {planUrl ? (
        <a href={planUrl} target="_blank" rel="noopener noreferrer" className="doc-button group">
          <div className="flex items-center gap-3">
            <div className="doc-button-icon"><Map size={20} /></div>
            <div className="text-left">
              <p className="font-bold text-sm text-foreground">Plan 2D du bien</p>
              <p className="text-xs text-muted-foreground">Plans architecturaux</p>
            </div>
          </div>
          <Download size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
        </a>
      ) : (
        <div className="doc-button opacity-50 cursor-not-allowed">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-muted text-muted-foreground"><Map size={20} /></div>
            <div className="text-left">
              <p className="font-bold text-sm text-muted-foreground">Plan 2D du bien</p>
              <p className="text-xs text-muted-foreground">Non disponible</p>
            </div>
          </div>
        </div>
      )}

      <a href={cgvUrl} target="_blank" rel="noopener noreferrer" className="doc-button group">
        <div className="flex items-center gap-3">
          <div className="doc-button-icon"><FileText size={20} /></div>
          <div className="text-left">
            <p className="font-bold text-sm text-foreground">Conditions Générales</p>
            <p className="text-xs text-muted-foreground">Règlement CPI</p>
          </div>
        </div>
        <Download size={18} className="text-muted-foreground group-hover:text-primary transition-colors" />
      </a>
    </div>
  );
};

export default PropertyDocuments;
