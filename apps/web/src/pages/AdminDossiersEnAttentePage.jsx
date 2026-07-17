
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, Search, Filter } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const AdminDossiersEnAttentePage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === 'superadmin';
  const [dossiers, setDossiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const dateStr = sevenDaysAgo.toISOString().replace('T', ' ');

        const res = await pb.collection('registrations').getFullList({
          filter: `status = 'En traitement' && updated < '${dateStr}'`,
          expand: 'agent_id',
          sort: 'updated',
          $autoCancel: false
        });
        setDossiers(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredDossiers = dossiers.filter(d => 
    `${d.firstName} ${d.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
    d.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-12 p-8">
      <Helmet><title>Dossiers en attente | Administration CPI</title></Helmet>
      
      <div className="flex items-center gap-4 mb-2">
        <Button variant="outline" size="icon" onClick={() => navigate('/admin/dashboard')} className="shrink-0">
          <ArrowLeft size={18} />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dossiers en attente (7+ jours)</h1>
          <p className="text-muted-foreground mt-1">Dossiers n'ayant reçu aucune action depuis plus d'une semaine.</p>
        </div>
      </div>

      <div className="bg-card shadow-sm border border-border rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input 
            placeholder="Rechercher par nom ou email..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="bg-card shadow-sm border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 space-y-4">
              {[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : filteredDossiers.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center">
              <Clock size={40} className="mb-4 opacity-50" />
              <p>Aucun dossier en attente depuis plus de 7 jours.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Dernière MAJ</TableHead>
                  <TableHead>Agent assigné</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDossiers.map(dossier => (
                  <TableRow key={dossier.id}>
                    <TableCell className="font-bold text-foreground">{dossier.firstName} {dossier.lastName}</TableCell>
                    <TableCell className="text-muted-foreground">{dossier.email}<br/>{dossier.phone}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                        Il y a {format(new Date(dossier.updated), 'd MMM yyyy', { locale: fr })}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {dossier.expand?.agent_id
                        ? dossier.expand.agent_id.name || `${dossier.expand.agent_id.firstName || ''} ${dossier.expand.agent_id.lastName || ''}`.trim() || 'Agent'
                        : <span className="text-muted-foreground italic">Non assigné</span>}
                    </TableCell>
                    <TableCell>
                      <Button asChild size="sm" variant="outline">
                        <Link to={isSuperAdmin ? `/superadmin/inscriptions/${dossier.id}` : `/admin/inscriptions/${dossier.id}`}>Voir le dossier</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDossiersEnAttentePage;
