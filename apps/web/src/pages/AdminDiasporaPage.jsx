
import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { 
  Globe, Users, CreditCard, Clock, Search, Filter, 
  Eye, CheckCircle, Ban, Loader2, ArrowUpDown
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

const AdminDiasporaPage = () => {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  // Filters and Sort
  const [searchTerm, setSearchTerm] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');
  const [financingFilter, setFinancingFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'created', direction: 'desc' });

  // Dialogs
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [selectedReg, setSelectedReg] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchDiasporaRegistrations = async () => {
    setLoading(true);
    try {
      const records = await pb.collection('registrations').getFullList({
        filter: "profil = 'diaspora'",
        sort: '-created',
        $autoCancel: false
      });
      setRegistrations(records);
    } catch (error) {
      console.error("Error fetching diaspora registrations:", error);
      toast.error("Impossible de charger les dossiers diaspora.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiasporaRegistrations();
  }, []);

  // Derived Statistics
  const stats = useMemo(() => {
    let total = registrations.length;
    let pending = 0;
    const countries = new Map();
    const financingTypes = { cbao: 0, personnel: 0, autre: 0 };

    registrations.forEach(reg => {
      // Pending
      if (reg.status === 'Nouveau' || reg.status === 'En traitement') pending++;
      
      // Country
      const country = reg.pays_residence || reg.country || 'Inconnu';
      countries.set(country, (countries.get(country) || 0) + 1);
      
      // Financing
      const fin = reg.type_financement || 'autre';
      if (financingTypes[fin] !== undefined) financingTypes[fin]++;
    });

    let topCountry = 'Aucun';
    let maxCount = 0;
    countries.forEach((count, country) => {
      if (count > maxCount) {
        maxCount = count;
        topCountry = country;
      }
    });

    return { total, pending, topCountry, financingTypes, uniqueCountries: Array.from(countries.keys()) };
  }, [registrations]);

  // Filter and Sort Logic
  const filteredAndSortedRegistrations = useMemo(() => {
    let filtered = registrations.filter(reg => {
      const searchMatch = `${reg.firstName} ${reg.lastName} ${reg.email}`.toLowerCase().includes(searchTerm.toLowerCase());
      const countryMatch = countryFilter === 'all' || (reg.pays_residence || reg.country) === countryFilter;
      const finMatch = financingFilter === 'all' || reg.type_financement === financingFilter;
      const statusMatch = statusFilter === 'all' || reg.status === statusFilter;
      return searchMatch && countryMatch && finMatch && statusMatch;
    });

    filtered.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      if (sortConfig.key === 'name') {
        aVal = `${a.lastName} ${a.firstName}`;
        bVal = `${b.lastName} ${b.firstName}`;
      }

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [registrations, searchTerm, countryFilter, financingFilter, statusFilter, sortConfig]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleApprove = async () => {
    if (!selectedReg) return;
    setProcessingId(selectedReg.id);
    try {
      await pb.collection('registrations').update(selectedReg.id, {
        status: 'Pré-approuvé',
        date_accorde: new Date().toISOString()
      }, { $autoCancel: false });
      toast.success("Dossier approuvé avec succès.");
      setApproveModalOpen(false);
      fetchDiasporaRegistrations();
    } catch (error) {
      toast.error("Erreur lors de l'approbation.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async () => {
    if (!selectedReg || !rejectReason.trim()) return;
    setProcessingId(selectedReg.id);
    try {
      await pb.collection('registrations').update(selectedReg.id, {
        status: 'Rejeté',
        raison_rejet: rejectReason
      }, { $autoCancel: false });
      toast.success("Dossier rejeté.");
      setRejectModalOpen(false);
      setRejectReason('');
      fetchDiasporaRegistrations();
    } catch (error) {
      toast.error("Erreur lors du rejet.");
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (reg) => {
    if (reg.raison_rejet) return <Badge variant="destructive">Rejeté</Badge>;
    switch(reg.status) {
      case 'Pré-approuvé': return <Badge className="bg-emerald-500 hover:bg-emerald-600">Approuvé</Badge>;
      case 'En traitement': return <Badge className="bg-blue-500 hover:bg-blue-600">En traitement</Badge>;
      case 'Signé': return <Badge className="bg-purple-500 hover:bg-purple-600">Signé</Badge>;
      case 'Commande créée': return <Badge className="bg-indigo-500 hover:bg-indigo-600">Converti</Badge>;
      default: return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">Nouveau</Badge>;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <Helmet>
        <title>Gestion Diaspora | Admin CPI</title>
      </Helmet>

      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-[#280500] flex items-center gap-3">
          <Globe className="text-[#8B1A1A]" size={32} />
          Dossiers Diaspora
        </h1>
        <p className="text-muted-foreground mt-1">
          Gestion des inscriptions de la diaspora sénégalaise.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-none shadow-sm bg-white">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
              <Users size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Inscriptions</p>
              <h3 className="text-2xl font-bold text-[#280500]">{stats.total}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
              <Globe size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Top Pays</p>
              <h3 className="text-xl font-bold text-[#280500] truncate max-w-[120px]">{stats.topCountry}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
              <CreditCard size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Financement CBAO</p>
              <h3 className="text-2xl font-bold text-[#280500]">{stats.financingTypes.cbao}</h3>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-white">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
              <Clock size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">En attente d'étude</p>
              <h3 className="text-2xl font-bold text-[#280500]">{stats.pending}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Section */}
      <Card className="border-none shadow-sm bg-white">
        <div className="p-6 border-b border-border flex flex-col lg:flex-row gap-4 justify-between items-center">
          <div className="relative w-full lg:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input 
              placeholder="Rechercher (Nom, email)..." 
              className="pl-10 bg-muted/30"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Filter size={16} />
            </div>
            <Select value={countryFilter} onValueChange={setCountryFilter}>
              <SelectTrigger className="w-[150px] bg-muted/30">
                <SelectValue placeholder="Pays" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les pays</SelectItem>
                {stats.uniqueCountries.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={financingFilter} onValueChange={setFinancingFilter}>
              <SelectTrigger className="w-[150px] bg-muted/30">
                <SelectValue placeholder="Financement" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous financements</SelectItem>
                <SelectItem value="cbao">CBAO</SelectItem>
                <SelectItem value="personnel">Personnel</SelectItem>
                <SelectItem value="autre">Autre</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px] bg-muted/30">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous statuts</SelectItem>
                <SelectItem value="Nouveau">Nouveau</SelectItem>
                <SelectItem value="En traitement">En traitement</SelectItem>
                <SelectItem value="Pré-approuvé">Approuvé</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow>
                <TableHead onClick={() => handleSort('name')} className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-1">Client <ArrowUpDown size={14} /></div>
                </TableHead>
                <TableHead onClick={() => handleSort('pays_residence')} className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-1">Pays <ArrowUpDown size={14} /></div>
                </TableHead>
                <TableHead>Financement</TableHead>
                <TableHead>Docs Fournis</TableHead>
                <TableHead onClick={() => handleSort('status')} className="cursor-pointer hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-1">Statut <ArrowUpDown size={14} /></div>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <Loader2 className="animate-spin text-primary mx-auto" size={32} />
                  </TableCell>
                </TableRow>
              ) : filteredAndSortedRegistrations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    Aucun dossier diaspora trouvé.
                  </TableCell>
                </TableRow>
              ) : (
                filteredAndSortedRegistrations.map((reg) => (
                  <TableRow key={reg.id} className="hover:bg-muted/10 transition-colors">
                    <TableCell>
                      <div className="font-medium">{reg.firstName} {reg.lastName}</div>
                      <div className="text-xs text-muted-foreground">{reg.email}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Globe size={14} className="text-muted-foreground" />
                        <span>{reg.pays_residence || reg.country || 'N/C'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {reg.type_financement === 'cbao' ? 'CBAO' : reg.type_financement || 'N/C'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {reg.idDocument ? <Badge variant="secondary" className="text-[10px]">ID</Badge> : null}
                        {reg.salarySlip ? <Badge variant="secondary" className="text-[10px]">Revenus</Badge> : null}
                        {!reg.idDocument && !reg.salarySlip && <span className="text-xs text-muted-foreground">Aucun</span>}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(reg)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="outline" size="sm" asChild className="h-8">
                          <Link to={`/admin/inscriptions/${reg.id}`}>
                            <Eye size={14} className="mr-2" /> Détails
                          </Link>
                        </Button>
                        {!reg.raison_rejet && reg.status !== 'Pré-approuvé' && reg.status !== 'Signé' && reg.status !== 'Commande créée' && (
                          <>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                              onClick={() => { setSelectedReg(reg); setApproveModalOpen(true); }}
                              disabled={processingId === reg.id}
                            >
                              <CheckCircle size={14} />
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                              onClick={() => { setSelectedReg(reg); setRejectModalOpen(true); }}
                              disabled={processingId === reg.id}
                            >
                              <Ban size={14} />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Approve Modal */}
      <Dialog open={approveModalOpen} onOpenChange={setApproveModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approuver le dossier Diaspora</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir pré-approuver le dossier de {selectedReg?.firstName} {selectedReg?.lastName} ? 
              Cette action enregistrera la date d'accord.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveModalOpen(false)}>Annuler</Button>
            <Button onClick={handleApprove} className="bg-emerald-600 hover:bg-emerald-700 text-white" disabled={processingId === selectedReg?.id}>
              {processingId === selectedReg?.id ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Confirmer l'approbation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Rejeter le dossier</DialogTitle>
            <DialogDescription>
              Veuillez indiquer la raison du rejet pour {selectedReg?.firstName} {selectedReg?.lastName}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea 
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="Ex: Documents non conformes, taux d'endettement trop élevé..."
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setRejectModalOpen(false); setRejectReason(''); }}>Annuler</Button>
            <Button variant="destructive" onClick={handleReject} disabled={!rejectReason.trim() || processingId === selectedReg?.id}>
              {processingId === selectedReg?.id ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Rejeter le dossier
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default AdminDiasporaPage;
