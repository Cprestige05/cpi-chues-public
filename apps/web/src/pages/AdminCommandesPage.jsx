
import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { Search, Loader2, Eye, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import pb from '@/lib/pocketbaseClient.js';

const AdminCommandesPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch from orders collection
        let ordersData = [];
        try {
          ordersData = await pb.collection('orders').getFullList({
            sort: '-created',
            $autoCancel: false
          });
        } catch (e) {
          console.warn("orders collection unavailable:", e);
        }

        // Also fetch registrations at late-stage statuses that may not have a corresponding order yet
        const lateStatuses = [
          'Commande créée', 'Signé', 'Contrat signé — documents déposés',
          'Terrain attribué', 'Chantier démarré', 'Construction en cours',
          'Gros œuvre terminé', 'Second œuvre terminé', 'Livraison programmée', 'Livré',
          'Financement validé', 'Paiement complet reçu',
        ];
        let regsData = [];
        try {
          const allRegs = await pb.collection('registrations').getFullList({
            sort: '-created',
            $autoCancel: false,
          });
          regsData = allRegs.filter(r => lateStatuses.includes(r.status));
        } catch (e) {
          console.warn("registrations fetch for commandes failed:", e);
        }

        // Merge: prefer orders records, supplement with regs that have no matching order
        const orderRegIds = new Set(ordersData.map(o => o.registrationId).filter(Boolean));
        const regsAsOrders = regsData
          .filter(r => !orderRegIds.has(r.id))
          .map(r => ({
            id: r.id,
            registrationId: r.id,
            clientName: `${r.firstName || ''} ${r.lastName || ''}`.trim() || r.email,
            programName: r.program || '—',
            type_bien: r.typologie_choisie || r.propertyType || '—',
            totalPrice: r.totalPrice || 0,
            status: r.status || 'EnCours',
            created: r.created,
            _fromReg: true,
          }));

        setOrders([...ordersData, ...regsAsOrders]);
      } catch (err) {
        console.error("Error fetching commandes:", err);
        setError("Impossible de charger les commandes.");
        setOrders([]);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();

    try {
      pb.collection('orders').subscribe('*', (e) => {
        if (e.action === 'create') {
          setOrders(prev => [e.record, ...prev]);
        } else if (e.action === 'update') {
          setOrders(prev => prev.map(o => o.id === e.record.id ? e.record : o));
        } else if (e.action === 'delete') {
          setOrders(prev => prev.filter(o => o.id !== e.record.id));
        }
      });
    } catch (err) {
      console.error("Subscription error:", err);
    }

    return () => {
      try {
        pb.collection('orders').unsubscribe('*');
      } catch (err) {
        console.error("Unsubscribe error:", err);
      }
    };
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const searchLower = searchTerm.toLowerCase();
      return (
        o.id.toLowerCase().includes(searchLower) ||
        o.clientName?.toLowerCase().includes(searchLower) ||
        o.programName?.toLowerCase().includes(searchLower) ||
        o.type_bien?.toLowerCase().includes(searchLower)
      );
    });
  }, [orders, searchTerm]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(amount || 0);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Commande créée':
      case 'completed':
      case 'Soldee':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600">Complétée</Badge>;
      case 'EnCours':
      case 'in_progress':
        return <Badge className="bg-blue-500 hover:bg-blue-600">En cours</Badge>;
      case 'Annulee':
      case 'rejected':
        return <Badge variant="destructive">Annulée</Badge>;
      default:
        return <Badge variant="outline">{status || 'En attente'}</Badge>;
    }
  };

  return (
    <>
      <Helmet>
        <title>Commandes | Admin CPI</title>
      </Helmet>

      <div className="bg-white border-b border-border px-8 py-6 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Commandes</h1>
          <p className="text-muted-foreground text-sm mt-1">Suivi des commandes et dossiers clients</p>
        </div>
      </div>

      <div className="p-8">
        {error && (
          <div className="mb-6 bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl flex items-center gap-3">
            <AlertTriangle size={20} />
            <p>{error}</p>
          </div>
        )}

        <Card>
          <CardHeader className="pb-4">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                placeholder="Rechercher par N° dossier, client, programme..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>N° Dossier</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Programme</TableHead>
                    <TableHead>Type de bien</TableHead>
                    <TableHead>Prix total</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-24 text-center">
                        <Loader2 className="animate-spin mx-auto text-primary" size={24} />
                      </TableCell>
                    </TableRow>
                  ) : filteredOrders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                        Aucune commande trouvée.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredOrders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium text-xs">{order.id}</TableCell>
                        <TableCell>{order.clientName}</TableCell>
                        <TableCell>{order.programName}</TableCell>
                        <TableCell className="capitalize">{order.type_bien?.replace('_', ' ')}</TableCell>
                        <TableCell className="font-medium">{formatCurrency(order.totalPrice || order.montant_total)}</TableCell>
                        <TableCell>{getStatusBadge(order.status || order.status_order)}</TableCell>
                        <TableCell>{new Date(order.created).toLocaleDateString('fr-FR')}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" asChild>
                            <Link to={`/admin/commandes/${order.id}`}>
                              <Eye size={16} />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default AdminCommandesPage;
