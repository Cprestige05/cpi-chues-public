
import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Hammer, Maximize2, Loader2, MessageSquare } from 'lucide-react';
import { motion } from 'framer-motion';
import pb from '@/lib/pocketbaseClient.js';
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent } from "@/components/ui/dialog";

const phaseColors = {
  'Préparation du terrain': 'bg-stone-100 text-stone-800 border-stone-200',
  'Fondations': 'bg-blue-100 text-blue-800 border-blue-200',
  'Élévation des murs': 'bg-orange-100 text-orange-800 border-orange-200',
  'Toiture': 'bg-red-100 text-red-800 border-red-200',
  'Second œuvre': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Finitions': 'bg-green-100 text-green-800 border-green-200',
  'Réception': 'bg-[#D38918]/20 text-[#1400FF] border-[#D38918]'
};

const GalerieChantier = ({ registrationId }) => {
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  useEffect(() => {
    if (!registrationId) return;

    const fetchUpdates = async () => {
      try {
        // Read directly from chantier_updates by registration_id (per-client collection)
        const res = await pb.collection('chantier_updates').getFullList({
          filter: `registration_id = "${registrationId}"`,
          sort: '-created',
          $autoCancel: false,
        });
        setUpdates(res);
      } catch (e) {
        console.error("Error fetching chantier updates", e);
      } finally {
        setLoading(false);
      }
    };

    fetchUpdates();

    // Real-time updates
    let unsub;
    pb.collection('chantier_updates').subscribe('*', (e) => {
      if (e.record.registration_id !== registrationId) return;
      if (e.action === 'create') setUpdates(prev => [e.record, ...prev]);
      else if (e.action === 'update') setUpdates(prev => prev.map(u => u.id === e.record.id ? e.record : u));
      else if (e.action === 'delete') setUpdates(prev => prev.filter(u => u.id !== e.record.id));
    }).then(u => { unsub = u; }).catch(console.error);

    return () => {
      if (unsub) unsub();
      else pb.collection('chantier_updates').unsubscribe('*');
    };
  }, [registrationId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  if (updates.length === 0) {
    return (
      <div className="bg-card rounded-2xl border border-dashed border-border p-12 text-center">
        <Hammer className="mx-auto text-muted-foreground mb-4 opacity-50" size={40} />
        <h3 className="font-bold text-foreground text-lg mb-2">Le chantier n'a pas encore démarré</h3>
        <p className="text-muted-foreground text-sm">Les premières photos apparaîtront ici dès le début des travaux de fondations.</p>
      </div>
    );
  }

  return (
    <div className="relative border-l-2 border-border ml-4 md:ml-6 pl-6 space-y-12">
      {updates.map((update, index) => (
        <motion.div 
          key={update.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: index * 0.1 }}
          className="relative"
        >
          {/* Timeline Dot */}
          <div className="absolute -left-[35px] top-0 w-6 h-6 rounded-full bg-primary flex items-center justify-center ring-4 ring-background shadow-sm">
            <Hammer size={12} className="text-primary-foreground" />
          </div>

          <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
            <div className="p-6 border-b border-border/50">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-display font-bold text-xl text-foreground mb-1">{update.titre}</h3>
                  <p className="text-sm text-muted-foreground font-medium">
                    {format(new Date(update.created), "d MMMM yyyy 'à' HH:mm", { locale: fr })}
                  </p>
                </div>
                <Badge className={`${phaseColors[update.etape || update.phase] || 'bg-muted text-foreground'} border hover:opacity-100 px-3 py-1 text-xs font-bold uppercase tracking-wider`}>
                  {update.etape || update.phase}
                </Badge>
              </div>

              {update.description && (
                <p className="text-foreground/80 text-sm leading-relaxed mb-6">{update.description}</p>
              )}

              {/* Progress Bar */}
              <div className="mb-2">
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-muted-foreground">Avancement de la phase</span>
                  <span className="text-primary">{update.pourcentage_avancement}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full transition-all duration-1000" style={{ width: `${update.pourcentage_avancement}%` }} />
                </div>
              </div>
            </div>

            {/* Photos */}
            {update.photos && update.photos.length > 0 && (
              <div className="p-6 bg-muted/20">
                <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
                  {update.photos.map((photo, i) => {
                    const url = pb.files.getUrl(update, photo);
                    return (
                      <div
                        key={i}
                        role="button" tabIndex={0} aria-label={`Agrandir la photo de chantier ${i}`}
                        className="relative min-w-[200px] h-[150px] rounded-xl overflow-hidden group cursor-pointer shrink-0 snap-start shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        onClick={() => setSelectedPhoto(url)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedPhoto(url); } }}
                      >
                        <img src={url} alt={`Chantier ${i}`} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Maximize2 className="text-white" size={24} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Message CPI */}
            {update.message_cpi && (
              <div className="p-4 bg-secondary/10 border-t border-secondary/20 flex gap-3">
                <MessageSquare className="text-secondary shrink-0 mt-0.5" size={18} />
                <p className="text-sm font-medium text-secondary-foreground italic leading-relaxed">"{update.message_cpi}"</p>
              </div>
            )}
          </div>
        </motion.div>
      ))}

      {/* Lightbox */}
      <Dialog open={!!selectedPhoto} onOpenChange={(open) => !open && setSelectedPhoto(null)}>
        <DialogContent className="max-w-5xl p-0 overflow-hidden bg-black/95 border-none">
          {selectedPhoto && <img src={selectedPhoto} alt="Zoom chantier" className="w-full h-auto max-h-[85vh] object-contain" />}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default GalerieChantier;
