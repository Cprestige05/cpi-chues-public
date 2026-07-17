
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Download, Search, Filter, Loader2, Layers, Home, MapPin } from 'lucide-react';
import pb from '@/lib/pocketbaseClient';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const AdminOrdersPage = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterSegment, setFilterSegment] = useState('all');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const orders = await pb.collection('orders').getFullList({
        expand: 'client_id,registrationId',
        sort: '-created',
        $autoCancel: false
      });

      // Group by client_id
      const grouped = orders.reduce((acc, order) => {
        const clientId = order.client_id;
        if (!clientId) return acc;
        
        if (!acc[clientId]) {
          acc[clientId] = {
            client: order.expand?.client_id || { id: clientId, name: order.clientName },
            registration: order.expand?.registrationId,
            orders: [],
            totalEngagement: 0,
            segments: new Set()
          };
        }
        
        acc[clientId].orders.push(order);
        acc[clientId].totalEngagement += (order.totalPrice || 0);
        if (order.crm_segment) acc[clientId].segments.add(order.crm_segment);
        
        return acc;
      }, {});

      setClients(Object.values(grouped));
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(value);
  };

  const getTypeIcon = (type) => {
    if (type === 'villa') return <Home size={16} className="text-primary" />;
    if (type === 'parcelle') return <MapPin size={16} className="text-secondary" />;
    return <Layers size={16} />;
  };

  const filteredClients = clients.filter(c => {
    const matchesSearch = c.client.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.client.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = filterType === 'all' || c.orders.some(o => o.type_bien === filterType);
    const matchesSegment = filterSegment === 'all' || c.segments.has(filterSegment);

    return matchesSearch && matchesType && matchesSegment;
  });

  return (
    <>
      <Helmet>
        <title>Gestion des Commandes | Admin CPI</title>
      </Helmet>

      <div className="bg-white border-b border-border px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-bold text-foreground mb-1">Dossiers Clients & Commandes</h1>
          <p className="text-sm text-muted-foreground font-medium">
            Vue unifiée des engagements par client
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={fetchOrders} disabled={loading}>
            {loading ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
            Actualiser
          </Button>
          <Button className="bg-primary text-white">
            <Download size={16} className="mr-2" /> Exporter CSV
          </Button>
        </div>
      </div>

      <div className="p-8">
        <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
          <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-4 bg-muted/10">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                placeholder="Rechercher un client..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[180px] bg-white">
                <SelectValue placeholder="Type de bien" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                <SelectItem value="villa">Villas</SelectItem>
                <SelectItem value="parcelle">Parcelles</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterSegment} onValueChange={setFilterSegment}>
              <SelectTrigger className="w-[200px] bg-white">
                <SelectValue placeholder="Segment CRM" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les segments</SelectItem>
                <SelectItem value="hybrid">Hybride (Villa+Parcelle)</SelectItem>
                <SelectItem value="villa_cpi_build">Villa CPI</SelectItem>
                <SelectItem value="parcelle_seule">Parcelle Seule</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="p-12 flex justify-center">
              <Loader2 className="animate-spin text-primary" size={32} />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Biens Commandés</TableHead>
                  <TableHead>Engagement Total</TableHead>
                  <TableHead>Segments</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Aucun dossier client trouvé.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredClients.map((c, idx) => (
                    <TableRow key={idx} className="group">
                      <TableCell>
                        <div className="font-bold text-foreground">{c.client.name || c.orders[0]?.clientName}</div>
                        <div className="text-xs text-muted-foreground">{c.client.email || 'N/A'}</div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-2">
                          {c.orders.map(o => (
                            <div key={o.id} className="flex items-center gap-2 text-sm">
                              {getTypeIcon(o.type_bien)}
                              <span className="font-medium">{o.programName}</span>
                              <span className="text-muted-foreground">({o.surface}m²)</span>
                              <Badge variant="outline" className="text-[10px] h-5">{o.status}</Badge>
                            </div>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-bold text-primary">{formatCurrency(c.totalEngagement)}</div>
                        <div className="text-xs text-muted-foreground">{c.orders.length} commande(s)</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {Array.from(c.segments).map(seg => (
                            <Badge key={seg} variant="secondary" className="text-[10px]">
                              {seg === 'hybrid' ? 'Hybride' : seg.replace('_', ' ')}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm">Voir Dossier</Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </>
  );
};

export default AdminOrdersPage;
