import React from 'react';
import { X, Download, FileSpreadsheet, FileText } from 'lucide-react';

const ExportModal = ({ isOpen, onClose, onExportExcel, onExportPdf, selectedCount }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card w-full max-w-md rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h3 className="text-lg font-bold text-foreground">Exporter les données</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 space-y-6">
          <p className="text-sm text-muted-foreground">
            Vous êtes sur le point d'exporter {selectedCount > 0 ? `les ${selectedCount} inscriptions sélectionnées` : "toutes les inscriptions filtrées"}. Choisissez le format souhaité :
          </p>
          
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => { onExportExcel(); onClose(); }}
              className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 border-border hover:border-success hover:bg-success/5 transition-all group"
            >
              <FileSpreadsheet size={40} className="text-muted-foreground group-hover:text-success transition-colors" />
              <span className="font-bold text-foreground">Format Excel</span>
            </button>
            
            <button 
              onClick={() => { onExportPdf(); onClose(); }}
              className="flex flex-col items-center justify-center gap-3 p-6 rounded-xl border-2 border-border hover:border-destructive hover:bg-destructive/5 transition-all group"
            >
              <FileText size={40} className="text-muted-foreground group-hover:text-destructive transition-colors" />
              <span className="font-bold text-foreground">Format PDF</span>
            </button>
          </div>
        </div>
        
        <div className="p-4 border-t border-border bg-secondary/50 flex justify-end">
          <button onClick={onClose} className="admin-btn admin-btn-outline">
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;