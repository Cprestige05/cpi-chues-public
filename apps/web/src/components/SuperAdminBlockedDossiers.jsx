
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient.js';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, Clock, ArrowRight, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SuperAdminBlockedDossiers = () => {
  const [dossiers, setDossiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBlockedDossiers = async () => {
      try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const isoDate = sevenDaysAgo.toISOString().replace('T', ' ').substring(0, 19) + 'Z'; // PocketBase format

        const records = await pb.collection('registrations').getFullList({
          filter: `updated < "${isoDate}" && status != "Commande créée" && status != "Nouveau"`,
          expand: 'userId',
          sort: 'updated',
          $autoCancel: false
        });

        setDossiers(records);
      } catch (err) {
        console.error("Error fetching blocked dossiers:", err);
        setError("Impossible de charger les dossiers en attente.");
      } finally {
        setLoading(false);
      }
    };

    fetchBlockedDossiers();
  }, []);

  const getDaysSinceUpdate = (dateString) => {
    const diffTime = Math.abs(new Date() - new Date(dateString));
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  if (error) {
    return (
      <Card className="border-destructive/20 shadow-sm">
        <CardContent className="p-6 flex items-center gap-3 text-destructive">
          <AlertCircle size={20} />
          <p>{error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm border-border">
      <CardHeader className="pb-4 border-b border-border/50 flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
          <Clock className="text-orange-500" size={20} />
          Dossiers en attente depuis +7 jours
        </CardTitle>
        {!loading && dossiers.length > 0 && (
          <span className="bg-destructive text-destructive-foreground text-xs font-bold px-2.5 py-1 rounded-full">
            {dossiers.length} alerte{dossiers.length > 1 ? 's' : ''}
          </span>
        )}
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : dossiers.length === 0 ? (
          <div className="p-8 flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-[#1D9E75]/10 text-[#1D9E75] rounded-full flex items-center justify-center mb-3">
              <CheckCircle size={24} />
            </div>
            <p className="text-[#1D9E75] font-medium">Tous les dossiers sont à jour</p>
            <p className="text-sm text-muted-foreground mt-1">Aucun dossier n'est bloqué depuis plus de 7 jours.</p>
          </div>
        ) : (
          <div className="divide-y divide-border max-h-[400px] overflow-y-auto">
            {dossiers.map(dossier => (
              <div key={dossier.id} className="p-4 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-foreground">
                    {dossier.firstName} {dossier.lastName}
                  </h4>
                  <div className="flex items-center gap-3 mt-1 text-sm">
                    <span className="text-muted-foreground">{dossier.status}</span>
                    <span className="w-1 h-1 rounded-full bg-border"></span>
                    <span className="text-orange-600 font-medium flex items-center gap-1">
                      <Clock size={12} /> {getDaysSinceUpdate(dossier.updated)} jours
                    </span>
                  </div>
                </div>
                <Button asChild variant="outline" size="sm" className="shrink-0">
                  <Link to={`/superadmin/inscriptions/${dossier.id}`} className="flex items-center gap-2">
                    Voir le dossier <ArrowRight size={14} />
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SuperAdminBlockedDossiers;
