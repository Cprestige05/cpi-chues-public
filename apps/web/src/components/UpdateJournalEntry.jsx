import React, { useState } from 'react';
import { Calendar, User, Edit, Trash2, Image as ImageIcon } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import pb from '@/lib/pocketbaseClient.js';
import PhotoLightbox from './PhotoLightbox.jsx';

const UpdateJournalEntry = ({ entry, onEdit, onDelete }) => {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const photoUrls = entry.photos?.map(photo => pb.files.getUrl(entry, photo)) || [];

  const openLightbox = (index) => {
    setLightboxIndex(index);
    setIsLightboxOpen(true);
  };

  return (
    <div className="timeline-item">
      <div className="timeline-dot"></div>
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Badge variant={entry.isPublished ? "default" : "secondary"} className={entry.isPublished ? "bg-success hover:bg-success/90" : ""}>
                {entry.isPublished ? 'Visible clients' : 'Brouillon'}
              </Badge>
              <span className="text-sm text-muted-foreground flex items-center gap-1">
                <Calendar size={14} />
                {new Date(entry.created).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
            <h4 className="text-xl font-bold text-foreground">{entry.title}</h4>
          </div>
          
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={() => onEdit(entry)} className="h-8">
              <Edit size={14} className="mr-2" /> Modifier
            </Button>
            <Button variant="outline" size="sm" onClick={() => onDelete(entry.id)} className="h-8 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20">
              <Trash2 size={14} />
            </Button>
          </div>
        </div>

        <p className="text-muted-foreground whitespace-pre-wrap mb-6 leading-relaxed">
          {entry.description}
        </p>

        {photoUrls.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground mb-3">
              <ImageIcon size={16} className="text-muted-foreground" />
              Photos jointes ({photoUrls.length})
            </div>
            <div className="flex flex-wrap gap-3">
              {photoUrls.map((url, index) => (
                <div 
                  key={index} 
                  className="relative w-24 h-24 rounded-lg overflow-hidden cursor-pointer group border border-border"
                  onClick={() => openLightbox(index)}
                >
                  <img src={url} alt={`Update photo ${index + 1}`} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <ImageIcon size={20} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 text-sm text-muted-foreground pt-4 border-t border-border">
          <User size={14} />
          <span>Publié par <span className="font-medium text-foreground">{entry.publishedBy || 'Administrateur'}</span></span>
        </div>
      </div>

      <PhotoLightbox 
        photos={photoUrls} 
        initialIndex={lightboxIndex} 
        isOpen={isLightboxOpen} 
        onClose={() => setIsLightboxOpen(false)} 
      />
    </div>
  );
};

export default UpdateJournalEntry;