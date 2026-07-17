
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

const ClientEcheancierRedirectPage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  useEffect(() => {
    const findAndRedirect = async () => {
      if (!currentUser?.id) {
        navigate('/dashboard', { replace: true });
        return;
      }

      try {
        // Find user's registration
        const reg = await pb.collection('registrations')
          .getFirstListItem(`userId = "${currentUser.id}"`, { $autoCancel: false });

        // Find their order
        const order = await pb.collection('orders')
          .getFirstListItem(`registrationId = "${reg.id}"`, { $autoCancel: false });

        // Redirect to their specific écheancier
        navigate(`/dashboard/echeancier/${order.id}`, { replace: true });
      } catch (e) {
        // No registration or order found — go to dashboard
        navigate('/dashboard', { replace: true });
      }
    };

    findAndRedirect();
  }, [currentUser?.id, navigate]);

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="animate-spin text-primary" size={32} />
        <p className="text-muted-foreground font-medium">Chargement de votre échéancier...</p>
      </div>
    </div>
  );
};

export default ClientEcheancierRedirectPage;
