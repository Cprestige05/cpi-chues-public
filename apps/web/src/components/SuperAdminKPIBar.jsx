
import React, { useState, useEffect, useCallback } from 'react';
import { Users, FolderOpen, CheckCircle, Home } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { Skeleton } from '@/components/ui/skeleton';

/* ── Pipeline officiel CPI/CHUES ──────────────────────────────────────────
   Statuts "actifs" = dossiers en cours de traitement (ni Nouveau, ni
   terminal Rejeté, ni déjà finalisés Commande créée / Construction en cours)
   ────────────────────────────────────────────────────────────────────────── */
const FILTRE_ACTIFS =
  'status != "Nouveau" && status != "Rejeté" && status != "Commande créée" && status != "Construction en cours"';

const FILTRE_SIGNES =
  'status = "Contrat signé — documents déposés" || status = "Signé" || status = "Commande créée" || status = "Construction en cours"';

const SuperAdminKPIBar = () => {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState({ total: 0, actifs: 0, signes: 0, dispo: 0 });

  const fetchKPIs = useCallback(async () => {
    try {
      const [resTotal, resActifs, resSignes, resDispo] = await Promise.allSettled([
        pb.collection('registrations').getList(1, 1, { $autoCancel: false }),
        pb.collection('registrations').getList(1, 1, {
          filter: FILTRE_ACTIFS,
          $autoCancel: false,
        }),
        pb.collection('registrations').getList(1, 1, {
          filter: FILTRE_SIGNES,
          $autoCancel: false,
        }),
        pb.collection('biens').getList(1, 1, {
          filter: 'statut = "disponible"',
          $autoCancel: false,
        }),
      ]);

      setKpis({
        total:  resTotal.status  === 'fulfilled' ? resTotal.value.totalItems  : 0,
        actifs: resActifs.status === 'fulfilled' ? resActifs.value.totalItems : 0,
        signes: resSignes.status === 'fulfilled' ? resSignes.value.totalItems : 0,
        dispo:  resDispo.status  === 'fulfilled' ? resDispo.value.totalItems  : 0,
      });
    } catch (err) {
      console.error('[SuperAdminKPIBar] fetchKPIs error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchKPIs();

    /* ── Subscriptions temps réel ── */
    let unsub = false;

    const onRegistrationChange = (e) => {
      if (unsub) return;
      if (e.action === 'create' || e.action === 'update' || e.action === 'delete') {
        fetchKPIs();
      }
    };
    const onBienChange = (e) => {
      if (unsub) return;
      if (e.action === 'create' || e.action === 'update' || e.action === 'delete') {
        fetchKPIs();
      }
    };

    pb.collection('registrations').subscribe('*', onRegistrationChange).catch(() => {});
    pb.collection('biens').subscribe('*', onBienChange).catch(() => {});

    return () => {
      unsub = true;
      pb.collection('registrations').unsubscribe('*').catch(() => {});
      pb.collection('biens').unsubscribe('*').catch(() => {});
    };
  }, [fetchKPIs]);

  const cards = [
    {
      title: "Total inscrits",
      value: kpis.total,
      icon: Users,
      color: "#8B1A1A",
      bg: "bg-[#8B1A1A]/10"
    },
    {
      title: "Dossiers actifs",
      value: kpis.actifs,
      icon: FolderOpen,
      color: "#C8A96E",
      bg: "bg-[#C8A96E]/10"
    },
    {
      title: "Contrats signés",
      value: kpis.signes,
      icon: CheckCircle,
      color: "#1D9E75",
      bg: "bg-[#1D9E75]/10"
    },
    {
      title: "Lots disponibles",
      value: kpis.dispo,
      icon: Home,
      color: "#378ADD",
      bg: "bg-[#378ADD]/10"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card, index) => (
        <div 
          key={index} 
          className="bg-white border border-[#E0D5C7] rounded-lg p-6 shadow-sm flex items-center gap-5 transition-transform hover:-translate-y-1 duration-300"
        >
          <div className={`w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 ${card.bg}`}>
            <card.icon size={28} style={{ color: card.color }} />
          </div>
          <div>
            {loading ? (
              <Skeleton className="h-10 w-20 mb-1" />
            ) : (
              <div 
                className="text-[32px] font-bold leading-none tracking-tight tabular-nums"
                style={{ color: card.color }}
              >
                {card.value.toLocaleString('fr-FR')}
              </div>
            )}
            <div className="text-sm font-medium text-muted-foreground mt-1">
              {card.title}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SuperAdminKPIBar;
