import React from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, ArrowRight, Image as ImageIcon } from 'lucide-react';
import pb from '@/lib/pocketbaseClient';

const RecentDocumentsBlock = ({ documents }) => {
  const getFileUrl = (doc) => {
    return pb.files.getUrl(doc, doc.file);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="dashboard-card p-6 flex flex-col h-full"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-foreground m-0 flex items-center gap-2">
          <FileText size={24} className="text-primary" />
          Mes derniers documents
        </h2>
      </div>

      <div className="flex-grow flex flex-col gap-4 mb-6">
        {!documents || documents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center h-full">
            <FileText size={48} className="text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">Aucun document disponible.</p>
          </div>
        ) : (
          documents.slice(0, 3).map((doc) => (
            <div key={doc.id} className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border hover:border-primary/30 transition-colors">
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  {doc.fileType === 'image' ? (
                    <ImageIcon size={20} className="text-primary" />
                  ) : (
                    <FileText size={20} className="text-primary" />
                  )}
                </div>
                <div className="truncate">
                  <h4 className="font-bold text-sm text-foreground truncate">{doc.fileName}</h4>
                  <p className="text-xs text-muted-foreground">
                    {new Date(doc.created).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>
              <a 
                href={getFileUrl(doc)} 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors shrink-0"
                title="Télécharger"
              >
                <Download size={20} />
              </a>
            </div>
          ))
        )}
      </div>

      <button className="text-primary font-bold text-sm flex items-center gap-1 hover:underline mt-auto self-start">
        Voir tous mes documents <ArrowRight size={16} />
      </button>
    </motion.div>
  );
};

export default RecentDocumentsBlock;