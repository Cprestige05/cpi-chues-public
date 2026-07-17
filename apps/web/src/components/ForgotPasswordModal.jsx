import React, { useState } from 'react';
import { toast } from 'sonner';
import { Loader2, X } from 'lucide-react';
import apiServerClient from '@/lib/apiServerClient.js';

const ForgotPasswordModal = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;

    console.log('[ForgotPassword] 1. Email saisi:', email);
    setIsLoading(true);
    
    try {
      const payload = { email };
      console.log('[ForgotPassword] 2. Payload envoyé à /auth/forgot-password:', payload);
      
      const response = await apiServerClient.fetch('/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      console.log('[ForgotPassword] 3. Statut HTTP reçu:', response.status);

      const responseData = await response.json();
      console.log('[ForgotPassword] 4. Données de réponse:', responseData);

      if (!response.ok || !responseData.success) {
        throw new Error(responseData.error || responseData.message || 'Erreur lors de l\'envoi');
      }

      toast.success('Email de réinitialisation envoyé');
      setEmail('');
      onClose();
    } catch (error) {
      console.error('[ForgotPassword] 5. Erreur interceptée:', error);
      toast.error(error.message || 'Erreur lors de l\'envoi');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-card text-card-foreground rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center p-6 border-b border-border/50">
          <h3 className="font-semibold text-xl">Mot de passe oublié</h3>
          <button 
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors rounded-full p-1 hover:bg-muted"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <p className="text-muted-foreground text-sm leading-relaxed">
              Entrez l'adresse email associée à votre compte. Nous vous enverrons un lien pour réinitialiser votre mot de passe.
            </p>
            
            <div className="space-y-2">
              <label htmlFor="reset-email" className="block text-sm font-medium">
                Adresse email
              </label>
              <input 
                id="reset-email"
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full p-3 rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                placeholder="votre@email.com"
              />
            </div>
            
            <div className="flex gap-3 pt-4">
              <button 
                type="button"
                onClick={onClose}
                className="flex-1 border border-input bg-background hover:bg-muted text-foreground h-11 rounded-lg font-medium transition-all"
              >
                Annuler
              </button>
              <button 
                type="submit"
                disabled={isLoading || !email}
                className="flex-1 flex items-center justify-center bg-primary hover:bg-primary/90 text-primary-foreground h-11 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Envoi...
                  </>
                ) : (
                  'Envoyer'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;