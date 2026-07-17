
import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { Search, Loader2, Eye, Users, Clock, CheckCircle, DollarSign, Download } from 'lucide-react';
import { toast } from 'sonner';
import { format, isAfter, subDays, startOfMonth, startOfDay } from 'date-fns';
import { fr } from 'date-fns/locale';

import { useAuth } from '@/contexts/AuthContext.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import pb from '@/lib/pocketbaseClient.js';
import { useDebounce } from '@/hooks/useDebounce.js';
import { useExport } from '@/hooks/useExport.js';

const AdminCommercialDashboard = () => {
  const { currentUser, isCommercial, isAdmin, isSuperAdmin } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [programFilter, setProgramFilter] = useState('all');

  const { exportToCSV, exportToExcel } = useExport();

  useEffect(() => {
    const fetchData = async () => {
      try {
        let regFilter = '';
        let ordFilter = '';
        
        if (isCommercial && !isAdmin && !isSuperAdmin) {
          regFilter = `commercialId = "${currentUser.id}"`;
          ordFilter = `commercialId = "${currentUser.id}"`;
        }

        const [regs, ords] = await Promise.all([
          pb.collection('registrations').getFullList({ filter: regFilter, sort: '-created', $autoCancel: false }),
          pb.collection('orders').getFullList({ filter: ordFilter, sort: '-created', $autoCancel: false })
        ]);

        setRegistrations(regs);
        setOrders(ords);
      } catch (error) {
        console.error('Error fetching commercial data:', error);
        toast.error('Erreur lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Real-time subscriptions
    pb.collection('registrations').subscribe('*', (e) => {
      if (isCommercial && !isAdmin && !isSuperAdmin && e.record.commercialId !== currentUser.id) return;
      
      if (e.action === 'create') {
        setRegistrations(prev => [e.record, ...prev]);
      } else if (e.action === 'update') {
        setRegistrations(prev => prev.map(r => r.id === e.record.id ? e.record : r));
      } else if (e.action === 'delete') {
        setRegistrations(prev => prev.filter(r => r.id !== e.record.id));
      }
    });

    pb.collection('orders').subscribe('*', (e) => {
      if (isCommercial && !isAdmin && !isSuperAdmin && e.record.commercialId !== currentUser.id) return;

      if (e.action === 'create') {
        setOrders(prev => [e.record, ...prev]);
      } else if (e.action === 'update') {
        setOrders(prev => prev.map(o => o.id === e.record.id ? e.record : o));
      } else if (e.action === 'delete') {
        setOrders(prev => prev.filter(o => o.id !== e.record.id));
      }
    });

    return () => {
      pb.collection('registrations').unsubscribe('*');
      pb.collection('orders').unsubscribe('*');
    };
  }, [currentUser, isCommercial, isAdmin, isSuperAdmin]);

  const programs = [...new Set(registrations.map(r => r.program).filter(Boolean))];

  const filteredRegistrations = useMemo(() => {
    return registrations.filter(reg => {
      const searchLower = debouncedSearch.toLowerCase();
      const clientName = `${reg.firstName} ${reg.lastName}`.toLowerCase();
      
      const matchesSearch = !debouncedSearch || 
        clientName.includes(searchLower) ||
        (reg.email || '').toLowerCase().includes(searchLower) ||
        (reg.phone || '').toLowerCase().includes(searchLower) ||
        (reg.id || '').toLowerCase().includes(searchLower);

      const matchesStatus = statusFilter === 'all' || 
        (reg.status || 'Nouveau').toLowerCase() === statusFilter.toLowerCase();

      const matchesProgram = programFilter === 'all' || reg.program === programFilter;

      let matchesDate = true;
      if (dateFilter !== 'all') {
        const regDate = new Date(reg.created);
        const now = new Date();
        if (dateFilter === 'today') {
          matchesDate = isAfter(regDate, startOfDay(now));
        } else if (dateFilter === 'week') {
          matchesDate = isAfter(regDate, subDays(now, 7));
        } else if (dateFilter === 'month') {
          matchesDate = isAfter(regDate, startOfMonth(now));
        }
      }

      return matchesSearch && matchesStatus && matchesProgram && matchesDate;
    });
  }, [registrations, debouncedSearch, statusFilter, dateFilter, programFilter]);

  const getExportData = () => {
    return filteredRegistrations.map(r => ({
      'Client': `${r.firstName} ${r.lastName}`,
      'Email': r.email || '-',
      'Téléphone': r.phone || '-',
      'Programme': r.program || '-',
      'Statut': r.status || 'Nouveau',
      'Budget': r.monthlyBudget || 0,
      'Date': new Date(r.created).toLocaleDateString('fr-FR')
    }));
  };

  const handleExportCSV = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    exportToCSV(getExportData(), `commercial_dashboard_${dateStr}.csv`);
  };

  const handleExportExcel = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    exportToExcel(getExportData(), `commercial_dashboard_${dateStr}.xlsx`);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(amount || 0);
  };

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'approuvée':
      case 'commande créée':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600">{status}</Badge>;
      case 'en traitement':
      case 'pré-approuvé':
      case 'dossier cbao':
        return <Badge className="bg-blue-500 hover:bg-blue-600">{status}</Badge>;
      case 'rejetée':
        return <Badge variant="destructive">{status}</Badge>;
      default:
        return <Badge variant="outline">{status || 'Nouveau'}</Badge>;
    }
  };

  // KPIs based on ALL data for accurate totals
  const totalDossiers = registrations.length;
  const commandesCreees = orders.length;
  const totalRevenue = orders.reduce((sum, order) => sum + (order.totalPrice || 0), 0);
  const uniqueClients = new Set(registrations.map(r => r.email)).size;

  return (
    <>
      <Helmet>
        <title>Tableau de bord commercial | Admin CPI</title>
      </Helmet>

      <div className="bg-white border-b border-border px-8 py-6 flex items-center justify-between sticky top-0 z-10 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tableau de bord commercial</h1>
          <p className="text-muted-foreground text-sm mt-1">Suivi de vos performances et dossiers clients</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportCSV} disabled={filteredRegistrations.length === 0}>
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
          <Button variant="outline" onClick={handleExportExcel} disabled={filteredRegistrations.length === 0}>
            <Download className="mr-2 h-4 w-4" /> Export Excel
          </Button>
        </div>
      </div>

      <div className="p-8 space-y-8">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="border-l-4 border-l-blue-500 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <Users size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Clients Uniques</p>
                <h3 className="text-2xl font-bold text-foreground">{uniqueClients}</h3>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-l-4 border-l-amber-500 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                <Clock size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Dossiers</p>
                <h3 className="text-2xl font-bold text-foreground">{totalDossiers}</h3>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-emerald-500 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Commandes Créées</p>
                <h3 className="text-2xl font-bold text-foreground">{commandesCreees}</h3>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                <DollarSign size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Chiffre d'Affaires</p>
                <h3 className="text-xl font-bold text-foreground">{formatCurrency(totalRevenue)}</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Table */}
        <Card className="shadow-sm">
          <CardHeader className="bg-muted/30 border-b border-border pb-4">
            <div className="flex flex-col lg:flex-row gap-4 justify-between">
              <CardTitle className="text-lg whitespace-nowrap pt-2">Dossiers Clients ({filteredRegistrations.length})</CardTitle>
              <div className="flex flex-col md:flex-row gap-4 w-full lg:w-auto">
                <div className="relative flex-1 md:w-64 lg:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                  <Input 
                    placeholder="Rechercher (nom, email, n°)..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10 bg-background"
                  />
                </div>
                
                <div className="flex gap-2 flex-wrap sm:flex-nowrap">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[140px] bg-background">
                      <SelectValue placeholder="Statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous statuts</SelectItem>
                      <SelectItem value="Nouveau">Nouveau</SelectItem>
                      <SelectItem value="En traitement">En traitement</SelectItem>
                      <SelectItem value="approuvée">Approuvé</SelectItem>
                      <SelectItem value="rejetée">Rejeté</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={programFilter} onValueChange={setProgramFilter}>
                    <SelectTrigger className="w-[160px] bg-background">
                      <SelectValue placeholder="Programme" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous programmes</SelectItem>
                      {programs.map(p => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={dateFilter} onValueChange={setDateFilter}>
                    <SelectTrigger className="w-[140px] bg-background">
                      <SelectValue placeholder="Période" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Toute période</SelectItem>
                      <SelectItem value="today">Aujourd'hui</SelectItem>
                      <SelectItem value="week">Cette semaine</SelectItem>
                      <SelectItem value="month">Ce mois</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/10">
                <TableRow>
                  <TableHead className="pl-6">Client</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Programme</TableHead>
                  <TableHead>Budget Mensuel</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center">
                      <Loader2 className="animate-spin mx-auto text-primary" size={24} />
                    </TableCell>
                  </TableRow>
                ) : filteredRegistrations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                      Aucun dossier ne correspond à vos critères.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRegistrations.map((reg) => (
                    <TableRow key={reg.id} className="hover:bg-muted/20 transition-colors">
                      <TableCell className="pl-6 font-medium">
                        <div className="font-bold text-foreground">{reg.firstName} {reg.lastName}</div>
                        <div className="text-xs text-muted-foreground font-mono">#{reg.id}</div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        <div>{reg.email}</div>
                        <div>{reg.phone}</div>
                      </TableCell>
                      <TableCell>{reg.program || '-'}</TableCell>
                      <TableCell className="font-medium">{formatCurrency(reg.monthlyBudget)}</TableCell>
                      <TableCell>{getStatusBadge(reg.status)}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(reg.created), "d MMM yyyy", { locale: fr })}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <Button variant="ghost" size="icon" asChild className="hover:bg-primary/10 hover:text-primary">
                          <Link to={`/admin/inscriptions/${reg.id}`}>
                            <Eye size={18} />
                          </Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default AdminCommercialDashboard;
