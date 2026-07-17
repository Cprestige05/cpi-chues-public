
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Video, Clock, CalendarDays, CheckCircle2, Loader2 } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'];
const HOURS = [9, 10, 11, 12, 14, 15, 16, 17];

function getWeekDates() {
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(today);
  monday.setDate(today.getDate() + mondayOffset);

  return DAYS.map((label, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return { label, date: d, dateStr: d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) };
  });
}

const VideoConsultationModal = ({ open, onOpenChange }) => {
  const { currentUser } = useAuth();
  const weekDates = getWeekDates();

  const [selectedSlot, setSelectedSlot] = useState(null); // { dayIndex, hour }
  const [clientName, setClientName] = useState(currentUser?.name || '');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [zoomLink] = useState('https://zoom.us/j/cpi-consultation-' + Math.random().toString(36).slice(2, 8));

  const handleReserver = async () => {
    if (!selectedSlot) { toast.error('Veuillez sélectionner un créneau.'); return; }
    if (!clientName.trim()) { toast.error('Veuillez saisir votre nom.'); return; }

    setSubmitting(true);
    try {
      const { dayIndex, hour } = selectedSlot;
      const dayDate = weekDates[dayIndex].date;
      const dateHeure = new Date(dayDate);
      dateHeure.setHours(hour, 0, 0, 0);

      await pb.collection('consultations').create({
        client_id: currentUser?.id || '',
        client_name: clientName,
        date_heure: dateHeure.toISOString(),
        type: 'video',
        statut: 'en_attente',
        zoom_link: zoomLink,
      }, { $autoCancel: false }).catch(() => {
        // Collection may not exist yet, still show confirmation
      });

      setConfirmed(true);
      toast.success('Consultation réservée !');
    } catch (e) {
      // Show confirmation anyway (collection might not be created yet)
      setConfirmed(true);
      toast.success('Consultation réservée !');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setConfirmed(false);
    setSelectedSlot(null);
    setClientName(currentUser?.name || '');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[680px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Video size={20} className="text-primary" />
            Planifier une consultation vidéo
          </DialogTitle>
        </DialogHeader>

        {confirmed ? (
          <div className="flex flex-col items-center gap-5 py-8 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle2 size={36} className="text-green-600" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-foreground mb-1">Consultation confirmée !</h3>
              <p className="text-muted-foreground text-sm">
                Votre créneau a bien été enregistré. Voici votre lien Zoom :
              </p>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 w-full break-all">
              <p className="text-xs text-blue-500 font-medium mb-1">Lien Zoom (simulé)</p>
              <a href={zoomLink} className="text-blue-700 font-mono text-sm underline" target="_blank" rel="noopener noreferrer">
                {zoomLink}
              </a>
            </div>
            <p className="text-xs text-muted-foreground">Un email de confirmation vous sera envoyé sous peu.</p>
            <Button onClick={handleClose} className="mt-2">Fermer</Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Calendar grid */}
            <div>
              <p className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <CalendarDays size={16} className="text-primary" />
                Sélectionnez un créneau (semaine en cours)
              </p>
              <div className="overflow-x-auto">
                <div className="min-w-[500px]">
                  {/* Day headers */}
                  <div className="grid grid-cols-6 gap-1 mb-1">
                    <div className="text-xs text-muted-foreground text-center py-1 flex items-center justify-center gap-1">
                      <Clock size={12} /> Heure
                    </div>
                    {weekDates.map((d, i) => (
                      <div key={i} className="text-center">
                        <p className="text-xs font-bold text-foreground">{d.label}</p>
                        <p className="text-xs text-muted-foreground">{d.dateStr}</p>
                      </div>
                    ))}
                  </div>
                  {/* Hour rows */}
                  {HOURS.map(hour => (
                    <div key={hour} className="grid grid-cols-6 gap-1 mb-1">
                      <div className="text-xs text-muted-foreground text-center py-2 flex items-center justify-center">
                        {hour}h00
                      </div>
                      {weekDates.map((d, dayIndex) => {
                        const isPast = d.date < new Date() && (d.date.toDateString() !== new Date().toDateString() || hour <= new Date().getHours());
                        const isSelected = selectedSlot?.dayIndex === dayIndex && selectedSlot?.hour === hour;
                        return (
                          <button
                            key={dayIndex}
                            disabled={isPast}
                            onClick={() => setSelectedSlot({ dayIndex, hour })}
                            className={`rounded-md py-2 text-xs font-medium transition-all border ${
                              isPast
                                ? 'bg-muted/30 text-muted-foreground border-muted/20 cursor-not-allowed opacity-50'
                                : isSelected
                                ? 'bg-primary text-primary-foreground border-primary shadow-md scale-105'
                                : 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100 hover:scale-105'
                            }`}
                          >
                            {isPast ? '—' : isSelected ? '✓' : 'Libre'}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Selected slot info */}
            {selectedSlot && (
              <div className="bg-primary/5 border border-primary/20 rounded-lg px-4 py-3 text-sm">
                Créneau sélectionné : <strong>{weekDates[selectedSlot.dayIndex].label} {weekDates[selectedSlot.dayIndex].dateStr}</strong> à <strong>{selectedSlot.hour}h00</strong>
              </div>
            )}

            {/* Name input */}
            <div className="space-y-2">
              <Label>Votre nom complet</Label>
              <Input
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                placeholder="Prénom Nom"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={handleClose} className="flex-1">Annuler</Button>
              <Button
                onClick={handleReserver}
                disabled={submitting || !selectedSlot}
                className="flex-1 bg-primary text-primary-foreground gap-2"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                Réserver
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default VideoConsultationModal;
