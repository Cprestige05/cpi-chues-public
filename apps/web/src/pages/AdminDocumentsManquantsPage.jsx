
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileWarning, Search, Mail } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from 'sonner';

const AdminDocumentsManquantsPage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === 'superadmin';
  const [dossiers, setDossiers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await pb.collection('registrations').getFullList({
          filter: `documents_manquants != '' && documents_manquants != null`,
          sort: '-created',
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

  const handleRelancer = async (dossier) => {
    try {
      await pb.collection('notifications').create({
        userId: dossier.userId,
        title: 'Documents manquants — Relance',
        message: `Rappel : votre dossier nécessite les documents suivants : ${dossier.documents_manquants}. Veuillez les soumettre dès que possible.`,
        type: 'warning',
        isRead: false,
      }, { $autoCancel: false });
      toast.success(`Notification envoyée à ${dossier.firstName} ${dossier.lastName}`);
    } catch (err) {
      console.error(err);
      toast.error('Erreur lors de l\'envoi de la notification');
    }
  };

  const filteredDossiers = dossiers.filter(d =>
    `${d.firstName} ${d.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
    d.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-12 p-8">
      <Helmet><title>Documents Manquants | Administration CPI</title></Helmet>
      
      <div className="flex items-center gap-4 mb-2">
        <Button variant="outline" size="icon" onClick={() => navigate('/admin/dashboard')} className="shrink-0">
          <ArrowLeft size={18} />
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Documents manquants</h1>
          <p className="text-muted-foreground mt-1">Dossiers signalés avec des pièces justificatives absentes ou invalides.</p>
        </div>
      </div>

      <div className="bg-card shadow-sm border border-border rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input 
            placeholder="Rechercher par nom..." 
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
              <FileWarning size={40} className="mb-4 opacity-50" />
              <p>Aucun dossier avec documents manquants.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Pièces manquantes</TableHead>
                  <TableHead>Date d'inscription</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDossiers.map(dossier => (
                  <TableRow key={dossier.id}>
                    <TableCell className="font-bold text-foreground">
                      {dossier.firstName} {dossier.lastName}
                      <br/><span className="font-normal text-muted-foreground">{dossier.email}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-orange-50 text-orange-800 border-orange-200 max-w-[300px] truncate block">
                        {dossier.documents_manquants}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{format(new Date(dossier.created), 'dd/MM/yyyy', { locale: fr })}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-primary border-primary/30 hover:bg-primary/10"
                          onClick={() => handleRelancer(dossier)}
                          disabled={!dossier.userId}
                          title={!dossier.userId ? 'Aucun compte utilisateur lié' : 'Envoyer une notification au client'}
                        >
                          <Mail size={14} className="mr-2" /> Relancer
                        </Button>
                        <Button asChild size="sm" variant="outline">
                          <Link to={isSuperAdmin ? `/superadmin/inscriptions/${dossier.id}` : `/admin/inscriptions/${dossier.id}`}>Détails</Link>
                        </Button>
                      </div>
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

export default AdminDocumentsManquantsPage;
