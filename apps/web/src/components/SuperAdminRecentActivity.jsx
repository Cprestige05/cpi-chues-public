
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient.js';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Activity, ArrowRight, UserPlus, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const STATUS_COLORS = {
  'Nouveau':       'bg-blue-100 text-blue-700',
  'En traitement': 'bg-yellow-100 text-yellow-700',
  'Pré-approuvé':  'bg-emerald-100 text-emerald-700',
  'Accord CBAO':   'bg-teal-100 text-teal-700',
  'Signé':         'bg-indigo-100 text-indigo-700',
  'Commande créée':'bg-purple-100 text-purple-700',
  'Rejeté':        'bg-red-100 text-red-700',
};

const statusColor = (s) => STATUS_COLORS[s] || 'bg-gray-100 text-gray-700';

const SuperAdminRecentActivity = () => {
  const [items, setItems]   = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const records = await pb.collection('registrations').getList(1, 8, {
        sort: '-created',
        fields: 'id,firstName,lastName,status,program,created,email',
        $autoCancel: false,
      });
      setItems(records.items);
    } catch (e) {
      console.error('[SuperAdminRecentActivity]', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <Card className="shadow-sm border-border flex flex-col">
      <CardHeader className="pb-4 border-b border-border/50 flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-bold text-foreground flex items-center gap-2">
          <Activity className="text-[#8B1A1A]" size={20} />
          Inscriptions récentes
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={load} title="Rafraîchir">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </Button>
          <Button asChild variant="outline" size="sm" className="text-xs h-8">
            <Link to="/superadmin/inscriptions" className="flex items-center gap-1">
              Tout voir <ArrowRight size={12} />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0 flex-1">
        {loading ? (
          <div className="p-4 space-y-3">
            {[1,2,3,4,5].map(i => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <UserPlus className="mx-auto mb-2 opacity-30" size={32} />
            <p>Aucune inscription pour le moment.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {items.map(reg => (
              <Link
                key={reg.id}
                to={`/superadmin/inscriptions/${reg.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#8B1A1A]/10 flex items-center justify-center shrink-0">
                    <span className="text-xs font-bold text-[#8B1A1A]">
                      {(reg.firstName?.[0] || '?').toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-foreground truncate group-hover:text-[#8B1A1A] transition-colors">
                      {reg.lastName} {reg.firstName}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {reg.program || reg.email || '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-3">
                  <Badge className={`text-[10px] font-medium px-2 py-0.5 ${statusColor(reg.status)}`}>
                    {reg.status || 'Nouveau'}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground hidden sm:block">
                    {format(new Date(reg.created), 'd MMM', { locale: fr })}
                  </span>
                  <ArrowRight size={14} className="text-muted-foreground group-hover:text-[#8B1A1A] transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default SuperAdminRecentActivity;
