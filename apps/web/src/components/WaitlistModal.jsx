
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, ListOrdered } from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

const WaitlistModal = ({ isOpen, onClose, bien, program }) => {
  const { currentUser } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    telephone: '',
    notes: ''
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        email: currentUser?.email || '',
        telephone: currentUser?.phone || '',
        notes: ''
      });
    }
  }, [isOpen, currentUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email) {
      toast.error("L'email est requis pour la liste d'attente.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Find max position
      const result = await pb.collection('waitlist').getList(1, 1, {
        filter: `bien_id="${bien.id}"`,
        sort: '-position',
        $autoCancel: false
      });
      
      const newPosition = result.items.length > 0 ? result.items[0].position + 1 : 1;

      await pb.collection('waitlist').create({
        user_id: currentUser?.id || null,
        bien_id: bien.id,
        programme_id: program.id,
        email: formData.email,
        telephone: formData.telephone,
        notes: formData.notes,
        position: newPosition,
        statut: 'en_attente'
      }, { $autoCancel: false });

      toast.success("Vous avez bien été ajouté à la liste d'attente !");
      onClose();
    } catch (error) {
      console.error("Erreur lors de l'ajout à la liste d'attente:", error);
      toast.error("Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ListOrdered className="text-primary" size={20} />
            Rejoindre la liste d'attente
          </DialogTitle>
          <DialogDescription>
            Ce lot est actuellement indisponible ou très demandé. Inscrivez-vous pour être prioritaire en cas de désistement.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Adresse email *</label>
            <Input 
              name="email" 
              type="email" 
              required 
              value={formData.email} 
              onChange={handleChange} 
              placeholder="votre@email.com"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Téléphone</label>
            <Input 
              name="telephone" 
              type="tel" 
              value={formData.telephone} 
              onChange={handleChange} 
              placeholder="+221 77 000 00 00"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Notes (Optionnel)</label>
            <Textarea 
              name="notes" 
              value={formData.notes} 
              onChange={handleChange} 
              placeholder="Avez-vous une demande spécifique ?"
              rows={3}
            />
          </div>
          
          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Rejoindre
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default WaitlistModal;
