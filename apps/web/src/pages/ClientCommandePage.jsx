
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useOutletContext, Link } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient.js';
import { ShoppingCart, MapPin, Maximize, Activity, ArrowRight, AlertTriangle, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { logDebug, logError, logDataFetch, logPermissionError } from '@/lib/debugUtils.js';

const ClientCommandePage = () => {
  const context = useOutletContext();
  const registrationId = context?.registrationId;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrder = async () => {
    if (!registrationId) {
      logDebug('ClientCommandePage', 'No registrationId available, skipping fetch');
      setLoading(false);
      return;
    }

    logDataFetch('ClientCommandePage', 'orders', { filter: `registrationId = "${registrationId}"` });
    setLoading(true);
    setError(null);

    try {
      const orderData = await pb.collection('orders').getFirstListItem(`registrationId = "${registrationId}"`, {
        $autoCancel: false
      });
      logDebug('ClientCommandePage', 'Order fetched successfully', orderData);
      setOrder(orderData);
    } catch (err) {
      if (err.status === 404) {
        logDebug('ClientCommandePage', 'No order found for this registration (404)');
        setOrder(null);
      } else {
        logPermissionError('ClientCommandePage', err);
        setError("Impossible de charger les détails de votre commande. Veuillez réessayer.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [registrationId]);

  const formatCurrency = (val) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(val || 0);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <AlertTriangle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-2">Erreur de chargement</h2>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button onClick={fetchOrder} className="gap-2">
          <RefreshCw size={16} /> Réessayer
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Helmet>
        <title>Ma Commande | CPI Immobilier</title>
      </Helmet>

      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Ma Commande</h1>
        <p className="text-muted-foreground mt-2">Détails de votre bien immobilier réservé.</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : !order ? (
        <Card className="bg-muted/20 border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <ShoppingCart className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Commande en cours de traitement</h3>
            <p className="text-muted-foreground mt-2 max-w-md mb-6">
              Votre commande sera affichée ici une fois que votre dossier sera totalement validé et la convention signée.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-border shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="bg-muted/20 border-b border-border pb-4">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xl">Détails du Bien</CardTitle>
                  <span className="px-3 py-1 bg-primary/10 text-primary text-sm font-bold rounded-full">
                    {order.status || 'Active'}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                  <div>
                    <span className="text-sm text-muted-foreground block mb-1">Programme</span>
                    <span className="font-bold text-lg text-foreground flex items-center gap-2">
                      <MapPin size={16} className="text-primary"/> {order.programName}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground block mb-1">Référence du Lot</span>
                    <span className="font-bold text-lg text-foreground">{order.lotReference || 'En attente d\'attribution'}</span>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground block mb-1">Type de bien</span>
                    <span className="font-medium text-foreground capitalize">{order.type_bien?.replace('_', ' ')}</span>
                  </div>
                  <div>
                    <span className="text-sm text-muted-foreground block mb-1">Surface</span>
                    <span className="font-medium text-foreground flex items-center gap-2">
                      <Maximize size={16} className="text-primary"/> {order.surface} m²
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="bg-muted/20 border-b border-border pb-4">
                <CardTitle className="text-xl">Financement</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-4 border-b border-border/50">
                    <span className="text-muted-foreground">Prix Total</span>
                    <span className="text-xl font-bold text-foreground">{formatCurrency(order.totalPrice || order.prix_total)}</span>
                  </div>
                  <div className="flex justify-between items-center pb-4 border-b border-border/50">
                    <span className="text-muted-foreground">Montant Déjà Versé</span>
                    <span className="text-lg font-semibold text-emerald-600">{formatCurrency(order.paidAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Reste à Payer</span>
                    <span className="text-lg font-semibold text-foreground">
                      {formatCurrency((order.totalPrice || order.prix_total || 0) - (order.paidAmount || 0))}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border-border shadow-sm bg-primary text-primary-foreground">
              <CardContent className="p-6 text-center space-y-4">
                <Activity className="w-12 h-12 mx-auto opacity-80" />
                <h3 className="text-xl font-bold">Votre Échéancier</h3>
                <p className="text-sm opacity-90">Consultez le détail de vos versements mensuels planifiés.</p>
                <Button variant="secondary" className="w-full mt-2" asChild>
                  <Link to={`/dashboard/echeancier/${order.id}`}>
                    Voir l'échéancier <ArrowRight size={16} className="ml-2"/>
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientCommandePage;
