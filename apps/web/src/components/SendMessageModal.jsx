
import React, { useState, useEffect } from 'react';
import { Send, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import pb from '@/lib/pocketbaseClient.js';

// Accepts either:
//   client={registrationRecord}  — registration has .userId field
//   clientId={string}            — direct user ID
//   clientName={string}          — display name
const SendMessageModal = ({ isOpen, onClose, client, clientId, clientName }) => {
  const [isSending, setIsSending] = useState(false);
  const [content, setContent] = useState('');

  // Resolve the user ID: prefer explicit clientId, otherwise use registration.userId
  const resolvedClientId = clientId || client?.userId || client?.id || null;
  const resolvedName = clientName || (client ? `${client.firstName || ''} ${client.lastName || ''}`.trim() : 'le client');

  useEffect(() => {
    if (isOpen) {
      setContent('');
    }
  }, [isOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!content.trim() || !resolvedClientId) {
      toast.error("Impossible d'envoyer : identifiant client manquant");
      return;
    }

    setIsSending(true);
    try {
      // Live messages schema: client_id (relation→users), sender (select: client/admin),
      //                       content (text), read (bool)
      await pb.collection('messages').create({
        client_id: resolvedClientId,
        sender: 'admin',
        content: content.trim(),
        read: false,
      }, { $autoCancel: false });

      toast.success("Message envoyé avec succès");
      onClose();
    } catch (error) {
      console.error("Erreur lors de l'envoi:", error);
      toast.error("Erreur lors de l'envoi du message");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Message pour {resolvedName}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSend} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Votre message</Label>
            <Textarea
              required
              rows={6}
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Écrivez votre réponse ici..."
            />
          </div>

          <Button
            type="submit"
            className="w-full gap-2"
            disabled={isSending || !content.trim()}
          >
            {isSending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            Envoyer le message
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SendMessageModal;
