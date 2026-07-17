
import React, { useState, useEffect } from 'react';
import { Phone, MessageCircle, UserCircle2, Loader2 } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Skeleton } from "@/components/ui/skeleton";

const MonAgent = () => {
  const { currentUser } = useAuth();
  const [agent, setAgent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    const fetchAgent = async () => {
      try {
        const reg = await pb.collection('registrations').getFirstListItem(`userId="${currentUser.id}"`, { expand: 'commercialId', $autoCancel: false });
        if (reg.expand?.commercialId) {
          setAgent(reg.expand.commercialId);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAgent();
  }, [currentUser]);

  if (loading) {
    return <Skeleton className="h-48 w-full rounded-2xl" />;
  }

  if (!agent) {
    return (
      <div className="bg-card rounded-2xl border p-6 text-center shadow-sm">
        <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-3">
          <UserCircle2 className="text-muted-foreground" size={24} />
        </div>
        <p className="text-foreground font-medium mb-1">Un agent vous sera assigné prochainement.</p>
        <p className="text-sm text-muted-foreground">Notre équipe étudie actuellement votre dossier.</p>
      </div>
    );
  }

  const statusColors = {
    'Disponible': 'bg-green-500',
    'Occupé': 'bg-orange-500',
    'Absent': 'bg-gray-400'
  };

  return (
    <div className="bg-card rounded-2xl border p-6 shadow-sm">
      <div className="flex items-center gap-4 mb-4">
        <div className="relative">
          {agent.photo ? (
            <img src={pb.files.getUrl(agent, agent.photo)} alt={agent.prenom} className="w-14 h-14 rounded-full object-cover border-2 border-border" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center border-2 border-primary/20">
              <UserCircle2 className="text-primary" size={28} />
            </div>
          )}
          <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-card ${statusColors[agent.statut] || 'bg-green-500'}`} title={agent.statut} />
        </div>
        <div>
          <h3 className="font-display font-bold text-lg text-foreground">{agent.prenom} {agent.nom}</h3>
          <p className="text-sm text-muted-foreground">{agent.role || 'Agent CPI'}</p>
        </div>
      </div>
      
      {agent.bio && (
        <p className="text-sm text-foreground/80 mb-6 line-clamp-2 italic border-l-2 border-primary/30 pl-3">"{agent.bio}"</p>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        {agent.telephone && (
          <a href={`tel:${agent.telephone}`} className="flex-1 flex items-center justify-center gap-2 bg-secondary/10 hover:bg-secondary/20 text-secondary-foreground border border-secondary/30 py-2.5 rounded-xl text-sm font-bold transition-colors">
            <Phone size={16} /> Appeler
          </a>
        )}
        {agent.whatsapp && (
          <a href={`https://wa.me/${agent.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-colors shadow-sm text-white ${currentUser?.est_diaspora ? 'bg-[#25D366] hover:bg-[#1da851] ring-2 ring-[#25D366]/50' : 'bg-[#25D366] hover:bg-[#1da851]'}`}>
            <MessageCircle size={16} /> WhatsApp
          </a>
        )}
      </div>
    </div>
  );
};

export default MonAgent;
