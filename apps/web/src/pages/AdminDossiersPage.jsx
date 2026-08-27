
import React, { useState, useEffect, useCallback } from 'react';
import useEscapeKey from '@/hooks/useEscapeKey.js';
import { Link } from 'react-router-dom';
import { Search, Download, Filter, X, FileDown, Eye, Loader2, AlertTriangle, RefreshCw, Building2, Home, Layers, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { logDebug, logError, logDataFetch, logPermissionError } from '@/lib/debugUtils.js';
import { useExport } from '@/hooks/useExport.js';
import { toast } from 'sonner';
import { generateDossierPDF } from '@/lib/dossierPdfGenerator.js';
import DossierRiskScore from '@/components/DossierRiskScore.jsx';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";

const AdminDossiersPage = () => {
  const { isAdmin, currentUser } = useAuth();
  // Data State
  const [registrations, setRegistrations] = useState([]);
  const [filteredRegistrations, setFilteredRegistrations] = useState([]);
  const [commercials, setCommercials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Map registrationId → overdue count
  const [overdueMap, setOverdueMap] = useState({});
  
  // UI State
  const [showFilters, setShowFilters] = useState(false);
  const [exportingId, setExportingId] = useState(null);

  // Attribution programme/bien modal
  const [attrModalOpen, setAttrModalOpen]       = useState(false);
  const [attrReg, setAttrReg]                   = useState(null);
  const [attrPrograms, setAttrPrograms]         = useState([]);
  const [attrLots, setAttrLots]                 = useState([]);
  const [attrLoadingLots, setAttrLoadingLots]   = useState(false);
  const [attrSaving, setAttrSaving]             = useState(false);
  const [attrForm, setAttrForm]                 = useState({ programId: '', programme: '', typologie_choisie: '', zone_preference: '', lotId: '' });

  // Bulk select state
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkMsgOpen, setBulkMsgOpen] = useState(false);
  const [bulkMsg, setBulkMsg] = useState('');
  const [sendingBulk, setSendingBulk] = useState(false);

  useEscapeKey(attrModalOpen, () => setAttrModalOpen(false));
  useEscapeKey(bulkMsgOpen, () => setBulkMsgOpen(false));

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;

  // Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState([]);
  const [academieFilter, setAcademieFilter] = useState([]);
  const [typeBienFilter, setTypeBienFilter] = useState([]);
  const [programmeFilter, setProgrammeFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [commercialFilter, setCommercialFilter] = useState('');
  const [tauxMin, setTauxMin] = useState('');
  const [tauxMax, setTauxMax] = useState('');
  const [eligibiliteFilter, setEligibiliteFilter] = useState('Tous');

  const { exportToCSV, exportToExcel } = useExport();

  // Core Data Fetching function — filtered by role
  const fetchRegistrations = useCallback(async () => {
    logDebug('AdminDossiersPage', `Fetching registrations (admin=${isAdmin})`);
    setLoading(true);
    setError(null);
    try {
      logDataFetch('AdminDossiersPage', 'registrations & users');
      const [regsAll, comms] = await Promise.all([
        pb.collection('registrations').getFullList({ sort: '-created', $autoCancel: false }),
        pb.collection('users').getFullList({ filter: 'role = "commercial" || role = "agent_commercial"', $autoCancel: false })
      ]);

      // Admin sees everything; other roles see only dossiers assigned to them
      const regs = isAdmin
        ? regsAll
        : regsAll.filter(r =>
            r.agent_id === currentUser?.id ||
            r.commercialId === currentUser?.id ||
            // fallback: also show unassigned dossiers so admins can self-assign
            (!r.agent_id && !r.commercialId)
          );

      logDebug('AdminDossiersPage', `Showing ${regs.length}/${regsAll.length} dossiers`);
      setRegistrations(regs);
      setCommercials(comms);
    } catch (err) {
      logPermissionError("AdminDossiersPage", err);
      setError("Impossible de charger les dossiers. Assurez-vous d'avoir les bonnes permissions.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin, currentUser?.id]);

  // Load Data and setup Real-Time updates
  useEffect(() => {
    fetchRegistrations();

    // Subscription for reactive dashboard — store unsub for cleanup
    let unsub;
    pb.collection('registrations').subscribe('*', () => {
      logDebug('AdminDossiersPage', 'Registration collection changed, refreshing');
      fetchRegistrations();
    }).then(u => { unsub = u; }).catch(e => {
      logError('AdminDossiersPage', 'Failed to subscribe to registrations', e);
    });

    return () => {
      if (unsub) unsub();
      else pb.collection('registrations').unsubscribe('*').catch(() => {});
    };
  }, [fetchRegistrations]);

  // Fetch overdue echeances for visible registrations (batch, runs after registrations load)
  useEffect(() => {
    if (!registrations.length) { setOverdueMap({}); return; }

    const fetchOverdue = async () => {
      try {
        // 1. Get all orders linked to these registrations
        const regIds = registrations.map(r => `registrationId="${r.id}"`).join(' || ');
        const orders = await pb.collection('orders').getFullList({
          filter: regIds,
          fields: 'id,registrationId',
          $autoCancel: false,
        }).catch(() => []);

        if (!orders.length) return;

        // 2. Build a mapping orderId → registrationId
        const orderToReg = {};
        orders.forEach(o => { orderToReg[o.id] = o.registrationId; });

        // 3. Fetch overdue echeances for all those orders
        const today = new Date().toISOString().split('T')[0];
        const orderFilter = orders.map(o => `order_id="${o.id}"`).join(' || ');
        const echList = await pb.collection('echeancier').getFullList({
          filter: `(${orderFilter}) && statut != "Payé" && date_echeance < "${today} 00:00:00"`,
          fields: 'id,order_id,statut,date_echeance',
          $autoCancel: false,
        }).catch(() => []);

        // 4. Count per registration
        const map = {};
        echList.forEach(e => {
          const regId = orderToReg[e.order_id];
          if (!regId) return;
          map[regId] = (map[regId] || 0) + 1;
        });
        setOverdueMap(map);
      } catch (err) {
        console.error('[AdminDossiersPage] overdue fetch error', err);
      }
    };

    fetchOverdue();
  }, [registrations]);

  // Apply Filters
  useEffect(() => {
    if (!registrations.length) {
      setFilteredRegistrations([]);
      return;
    }

    let result = [...registrations];

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      result = result.filter(r => 
        (r.firstName + ' ' + r.lastName).toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.id || '').toLowerCase().includes(q)
      );
    }

    if (statusFilter.length) {
      result = result.filter(r => statusFilter.includes(r.status || 'Nouveau'));
    }
    if (academieFilter.length) {
      result = result.filter(r => academieFilter.includes(r.academy));
    }
    if (typeBienFilter.length) {
      result = result.filter(r => typeBienFilter.includes(r.propertyType || r.typologie_choisie));
    }
    if (programmeFilter) {
      result = result.filter(r => r.program === programmeFilter);
    }
    if (commercialFilter) {
      result = result.filter(r => r.commercialId === commercialFilter);
    }

    if (dateFrom) {
      const fromTime = new Date(dateFrom).getTime();
      result = result.filter(r => new Date(r.created).getTime() >= fromTime);
    }
    if (dateTo) {
      const toTime = new Date(dateTo).getTime() + 86399999;
      result = result.filter(r => new Date(r.created).getTime() <= toTime);
    }

    if (tauxMin !== '') {
      const min = parseFloat(tauxMin);
      result = result.filter(r => (r.taux_endettement || 0) >= min);
    }
    if (tauxMax !== '') {
      const max = parseFloat(tauxMax);
      result = result.filter(r => (r.taux_endettement || 0) <= max);
    }

    if (eligibiliteFilter !== 'Tous') {
      const isEligibleCheck = eligibiliteFilter === 'Éligible';
      result = result.filter(r => {
        const isEligible = (r.taux_endettement || 0) <= 40;
        return isEligibleCheck ? isEligible : !isEligible;
      });
    }

    setCurrentPage(1);
    setFilteredRegistrations(result);
  }, [
    registrations, searchTerm, statusFilter, academieFilter, typeBienFilter,
    programmeFilter, dateFrom, dateTo, commercialFilter, tauxMin, tauxMax, eligibiliteFilter
  ]);

  // Derived Data
  const uniqueAcademies = Array.from(new Set(registrations.map(r => r.academy).filter(Boolean))).sort();
  const uniquePrograms = Array.from(new Set(registrations.map(r => r.program).filter(Boolean))).sort();
  const statuses = [
    'Nouveau',
    'En traitement',
    'Pré-approuvé',
    'Accord CBAO',
    'Virement reçu — en vérification',
    'Contrat signé — documents déposés',
    'Signé',
    'Commande créée',
    'Construction en cours',
    'Rejeté',
  ];

  // Handlers
  const handleClearFilters = () => {
    setSearchTerm('');
    setStatusFilter([]);
    setAcademieFilter([]);
    setTypeBienFilter([]);
    setProgrammeFilter('');
    setDateFrom('');
    setDateTo('');
    setCommercialFilter('');
    setTauxMin('');
    setTauxMax('');
    setEligibiliteFilter('Tous');
  };

  // ── Attribution programme/bien handlers ──
  const handleOpenAttr = async (reg) => {
    setAttrReg(reg);
    setAttrForm({
      programId:         reg.programId || '',
      programme:         reg.program || '',
      typologie_choisie: reg.typologie_choisie || '',
      zone_preference:   reg.zone_preference || '',
      lotId:             '',
    });
    setAttrLots([]);
    setAttrModalOpen(true);
    try {
      const res = await pb.collection('programs').getFullList({ sort: 'titre', $autoCancel: false });
      setAttrPrograms(res);
      // If a programme is already set, pre-load lots
      if (reg.programId) {
        setAttrLoadingLots(true);
        const lots = await pb.collection('biens').getFullList({
          filter: `programId = "${reg.programId}" && statut = "disponible"`,
          sort: 'numero_lot', $autoCancel: false,
        }).catch(() => []);
        setAttrLots(lots);
        setAttrLoadingLots(false);
      }
    } catch { /* ignore */ }
  };

  const handleAttrProgramChange = async (programId) => {
    const prog = attrPrograms.find(p => p.id === programId);
    setAttrForm(f => ({ ...f, programId, programme: prog?.titre || '', lotId: '' }));
    setAttrLots([]);
    if (!programId) return;
    setAttrLoadingLots(true);
    try {
      const lots = await pb.collection('biens').getFullList({
        filter: `programId = "${programId}" && statut = "disponible"`,
        sort: 'numero_lot', $autoCancel: false,
      });
      setAttrLots(lots);
    } catch { setAttrLots([]); }
    finally { setAttrLoadingLots(false); }
  };

  const handleSaveAttr = async () => {
    if (!attrReg) return;
    setAttrSaving(true);
    try {
      const payload = {};
      if (attrForm.programme)         payload.program           = attrForm.programme;
      if (attrForm.programId)         payload.programId         = attrForm.programId;
      if (attrForm.typologie_choisie) payload.typologie_choisie = attrForm.typologie_choisie;
      if (attrForm.zone_preference)   payload.zone_preference   = attrForm.zone_preference;

      await pb.collection('registrations').update(attrReg.id, payload, { $autoCancel: false });

      // If a lot was selected, mark it as reserved and link
      if (attrForm.lotId) {
        await pb.collection('biens').update(attrForm.lotId, {
          statut: 'reserve', registrationId: attrReg.id,
        }, { $autoCancel: false }).catch(() => {});
      }

      // Notify client
      if (attrReg.userId) {
        await pb.collection('notifications').create({
          userId: attrReg.userId,
          title: '🏠 Programme attribué à votre dossier',
          message: `Votre dossier a été mis à jour : Programme "${attrForm.programme}"${attrForm.typologie_choisie ? `, type "${attrForm.typologie_choisie}"` : ''}. Consultez votre espace client pour les détails.`,
          type: 'success', isRead: false,
        }, { $autoCancel: false }).catch(() => {});
      }

      toast.success(`Dossier mis à jour — Programme "${attrForm.programme}" attribué`);
      setAttrModalOpen(false);
      fetchRegistrations();
    } catch (err) {
      toast.error("Erreur lors de l'attribution");
    } finally {
      setAttrSaving(false);
    }
  };

  const toggleArrayFilter = (setter, currentArray, value) => {
    const newArray = currentArray.includes(value)
      ? currentArray.filter(item => item !== value)
      : [...currentArray, value];
    setter(newArray);
  };

  const getExportData = () => {
    return filteredRegistrations.map(r => ({
      'N° Dossier': r.id.substring(0, 8).toUpperCase(),
      'Client': `${r.firstName} ${r.lastName}`,
      'Programme': r.program || '-',
      'Statut': r.status || 'Nouveau',
      'Date Création': new Date(r.created).toLocaleDateString('fr-FR'),
      'Dernière M.À.J': new Date(r.updated).toLocaleDateString('fr-FR')
    }));
  };

  const handleExportCSV = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    exportToCSV(getExportData(), `dossiers_${dateStr}.csv`);
  };

  const handleExportExcel = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    exportToExcel(getExportData(), `dossiers_${dateStr}.xlsx`);
  };

  const handleSendBulkMsg = async () => {
    if (!bulkMsg.trim()) return;
    setSendingBulk(true);
    let sent = 0;
    const selectedRegs = registrations.filter(r => selectedIds.has(r.id));
    for (const reg of selectedRegs) {
      try {
        const userId = reg.userId;
        if (!userId) continue;
        await pb.collection('messages').create({
          client_id: userId,
          sender: 'admin',
          contenu: bulkMsg.trim(),
          read: false,
        }, { $autoCancel: false });
        await pb.collection('notifications').create({
          userId,
          title: '📢 Message de l\'équipe CPI',
          message: bulkMsg.trim().substring(0, 100),
          type: 'info',
          isRead: false,
        }, { $autoCancel: false }).catch(() => {});
        sent++;
      } catch (e) {
        console.warn('Failed to send to', reg.id, e);
      }
    }
    toast.success(`Message envoyé à ${sent}/${selectedRegs.length} client(s)`);
    setBulkMsgOpen(false);
    setBulkMsg('');
    setSelectedIds(new Set());
    setSendingBulk(false);
  };

  const handleExportPDF = async (registration) => {
    setExportingId(registration.id);
    try {
      // Base client info from registration
      let client = {
        name: `${registration.firstName || ''} ${registration.lastName || ''}`.trim(),
        email: registration.email,
        phone: registration.phone
      };

      // Try fetching real user if linked
      if (registration.userId) {
        try {
          const user = await pb.collection('users').getOne(registration.userId, { $autoCancel: false });
          client = { ...client, ...user, name: user.name || client.name };
        } catch (e) {
          logDebug("AdminDossiersPage", "Utilisateur non trouvé, utilisation des données d'inscription");
        }
      }

      // Fetch order
      let order = null;
      if (registration.userId) {
        try {
          order = await pb.collection('orders').getFirstListItem(`client_id = "${registration.userId}"`, { $autoCancel: false });
        } catch (e) {
          logDebug("AdminDossiersPage", "Aucune commande trouvée pour ce client");
        }
      }

      // Fetch documents
      let documents = [];
      if (registration.userId) {
        try {
          documents = await pb.collection('documents').getFullList({ 
            filter: `userId = "${registration.userId}"`,
            $autoCancel: false 
          });
        } catch (e) {
          logDebug("AdminDossiersPage", "Erreur lors de la récupération des documents client");
        }
      }

      await generateDossierPDF(registration, client, order, documents);
      toast.success("Dossier PDF généré avec succès !");
    } catch (error) {
      logError("AdminDossiersPage", "Erreur lors de la génération du PDF", error);
      toast.error("Erreur lors de la génération du PDF.");
    } finally {
      setExportingId(null);
    }
  };

  const hasSearchTerm = searchTerm.length !== 0;
  const isDataEmpty = filteredRegistrations.length === 0;

  // Pagination computed values
  const totalPages = Math.ceil(filteredRegistrations.length / PAGE_SIZE);
  const paginatedRegistrations = filteredRegistrations.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  return (
    <div className="space-y-6 pb-12 p-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Dossiers Clients</h1>
          <p className="text-muted-foreground mt-1">Gérez, filtrez et exportez les dossiers d'inscription.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            onClick={() => setShowFilters(!showFilters)}
            className={`gap-2 ${showFilters ? 'bg-primary/10 border-primary/50 text-primary' : ''}`}
          >
            <Filter size={16} /> Filtres {statusFilter.length > 0 && `(${statusFilter.length})`}
          </Button>
          <Button 
            variant="outline"
            onClick={handleExportCSV} 
            disabled={isDataEmpty || loading}
            className="gap-2"
          >
            <Download size={16} /> Export CSV
          </Button>
          <Button 
            variant="outline"
            onClick={handleExportExcel} 
            disabled={isDataEmpty || loading}
            className="gap-2"
          >
            <Download size={16} /> Export Excel
          </Button>
        </div>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} />
            <p>{error}</p>
          </div>
          <Button onClick={fetchRegistrations} variant="outline" size="sm" className="border-destructive text-destructive hover:bg-destructive hover:text-white">
            <RefreshCw size={14} className="mr-2" /> Réessayer
          </Button>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative shadow-sm rounded-xl overflow-hidden">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
        <Input 
          placeholder="Rechercher par nom, email ou N° dossier..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-14 text-base bg-card border-border"
        />
        {hasSearchTerm && (
          <button 
            onClick={() => setSearchTerm('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <Card className="border-border shadow-sm animate-in slide-in-from-top-2">
          <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-semibold">Filtres avancés</CardTitle>
            <Button variant="ghost" size="sm" onClick={handleClearFilters} className="gap-2 text-muted-foreground hover:text-foreground">
              <X size={16} /> Réinitialiser
            </Button>
          </CardHeader>
          <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground border-b pb-2">Statut du dossier</h3>
              <div className="max-h-48 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                {statuses.map(status => {
                  const isChecked = statusFilter.includes(status);
                  return (
                    <label key={status} className="flex items-center gap-2 cursor-pointer group">
                      <input 
                        type="checkbox" 
                        checked={isChecked}
                        onChange={() => toggleArrayFilter(setStatusFilter, statusFilter, status)}
                        className="rounded border-input text-primary focus:ring-primary"
                      />
                      <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{status}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground border-b pb-2">Académie</h3>
                <div className="max-h-48 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                  {uniqueAcademies.map(academy => {
                    const isChecked = academieFilter.includes(academy);
                    return (
                      <label key={academy} className="flex items-center gap-2 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={isChecked}
                          onChange={() => toggleArrayFilter(setAcademieFilter, academieFilter, academy)}
                          className="rounded border-input text-primary focus:ring-primary"
                        />
                        <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{academy}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Programme</label>
                <select 
                  value={programmeFilter} 
                  onChange={(e) => setProgrammeFilter(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                >
                  <option value="">Tous les programmes</option>
                  {uniquePrograms.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Agent / Commercial</label>
                <select 
                  value={commercialFilter} 
                  onChange={(e) => setCommercialFilter(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                >
                  <option value="">Tous les agents</option>
                  {commercials.map(c => <option key={c.id} value={c.id}>{c.name || c.email}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Éligibilité CBAO</label>
                <select 
                  value={eligibiliteFilter} 
                  onChange={(e) => setEligibiliteFilter(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                >
                  <option value="Tous">Tous</option>
                  <option value="Éligible">Éligible (≤ 40%)</option>
                  <option value="Non éligible">Non éligible (> 40%)</option>
                </select>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Période d'inscription</label>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="text-sm" />
                  <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="text-sm" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Taux d'endettement (%)</label>
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" placeholder="Min" value={tauxMin} onChange={(e) => setTauxMin(e.target.value)} />
                  <Input type="number" placeholder="Max" value={tauxMax} onChange={(e) => setTauxMax(e.target.value)} />
                </div>
              </div>
            </div>

          </CardContent>
        </Card>
      )}

      {/* Table */}
      <Card className="border-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-10">
                  <input type="checkbox"
                    checked={selectedIds.size === paginatedRegistrations.length && paginatedRegistrations.length > 0}
                    onChange={e => {
                      if (e.target.checked) setSelectedIds(new Set(paginatedRegistrations.map(r => r.id)));
                      else setSelectedIds(new Set());
                    }}
                    className="rounded"
                  />
                </TableHead>
                <TableHead>N° Dossier</TableHead>
                <TableHead>Nom Complet</TableHead>
                <TableHead>Programme</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Date Création</TableHead>
                <TableHead>Dernière M.À.J</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow key={idx}>
                    <TableCell><Skeleton className="w-5 h-5 rounded" /></TableCell>
                    <TableCell><Skeleton className="w-16 h-4" /></TableCell>
                    <TableCell><Skeleton className="w-32 h-4" /></TableCell>
                    <TableCell><Skeleton className="w-40 h-4" /></TableCell>
                    <TableCell><Skeleton className="w-24 h-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="w-24 h-4" /></TableCell>
                    <TableCell><Skeleton className="w-24 h-4" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="w-16 h-8 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : isDataEmpty ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                    Aucun dossier trouvé. Modifiez vos filtres ou vérifiez votre connexion.
                  </TableCell>
                </TableRow>
              ) : (
                paginatedRegistrations.map((reg) => {
                  const isExporting = exportingId === reg.id;
                  return (
                    <TableRow key={reg.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell>
                        <input type="checkbox"
                          checked={selectedIds.has(reg.id)}
                          onChange={e => setSelectedIds(prev => {
                            const next = new Set(prev);
                            e.target.checked ? next.add(reg.id) : next.delete(reg.id);
                            return next;
                          })}
                          className="rounded"
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                        {reg.id.substring(0, 8).toUpperCase()}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link to={`/admin/inscriptions/${reg.id}`} className="hover:text-primary hover:underline">
                            {reg.firstName} {reg.lastName}
                          </Link>
                          {overdueMap[reg.id] > 0 && (
                            <Badge variant="outline" className="text-xs bg-red-100 text-red-700 border-red-300 font-semibold shrink-0">
                              {overdueMap[reg.id]} retard{overdueMap[reg.id] > 1 ? 's' : ''}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm font-medium">
                        {reg.program ? (
                          <div>
                            <span>{reg.program}</span>
                            {reg.typologie_choisie && (
                              <span className="block text-xs text-muted-foreground mt-0.5">{reg.typologie_choisie.replace(/_/g,' ')}</span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200 text-xs font-semibold">
                            <AlertTriangle size={11} /> Sans programme
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="font-medium bg-background">
                            {reg.status || 'Nouveau'}
                          </Badge>
                          <DossierRiskScore registration={reg} />
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(reg.created).toLocaleDateString('fr-FR')}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(reg.updated).toLocaleDateString('fr-FR')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Quick attribution button for incomplete dossiers */}
                          {(!reg.program || !reg.typologie_choisie) && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1.5 text-amber-700 border-amber-300 hover:bg-amber-50 hover:border-amber-400"
                              title="Attribuer programme & bien"
                              onClick={() => handleOpenAttr(reg)}
                            >
                              <Building2 size={13} />
                              <span className="hidden sm:inline">Attribuer</span>
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            asChild
                            className="text-muted-foreground hover:text-primary"
                            title="Voir le dossier"
                          >
                            <Link to={`/admin/inscriptions/${reg.id}`}>
                              <Eye size={16} />
                            </Link>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2 hover:bg-primary hover:text-primary-foreground hover:border-primary"
                            disabled={isExporting}
                            onClick={() => handleExportPDF(reg)}
                          >
                            {isExporting ? <Loader2 size={14} className="animate-spin" /> : <FileDown size={14} />}
                            <span className="hidden sm:inline">PDF</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
        {!loading && (
          <div className="p-4 border-t border-border bg-muted/10 text-sm text-muted-foreground flex justify-between items-center">
            <span>Affichage de {filteredRegistrations.length} dossier(s)</span>
          </div>
        )}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border mt-2">
            <p className="text-sm text-muted-foreground">
              {filteredRegistrations.length} dossier(s) · Page {currentPage}/{totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="h-8">
                ← Précédent
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = Math.max(1, Math.min(currentPage - 2 + i, totalPages - 4 + i));
                return (
                  <Button
                    key={page}
                    variant={currentPage === page ? 'default' : 'outline'}
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </Button>
                );
              })}
              <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="h-8">
                Suivant →
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Bulk action floating bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#3A0E14] text-white px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-4">
          <span className="text-sm font-medium">{selectedIds.size} dossier(s) sélectionné(s)</span>
          <button
            onClick={() => setBulkMsgOpen(true)}
            className="bg-[#D38918] text-[#3A0E14] px-4 py-1.5 rounded-lg text-sm font-bold hover:bg-[#d4b87a] transition-colors"
          >
            📨 Envoyer un message
          </button>
          <button onClick={() => setSelectedIds(new Set())} className="text-white/60 hover:text-white text-sm">
            ✕ Annuler
          </button>
        </div>
      )}

      {/* ── Attribution Programme & Bien modal ── */}
      {attrModalOpen && attrReg && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
             onClick={e => { if (e.target === e.currentTarget) setAttrModalOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="attr-modal-title" className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#1400FF] to-[#a02020] px-6 py-5">
              <h2 id="attr-modal-title" className="text-white font-bold text-lg">Attribuer Programme & Bien</h2>
              <p className="text-white/70 text-sm mt-0.5">
                Dossier de <strong className="text-white">{attrReg.firstName} {attrReg.lastName}</strong>
              </p>
            </div>

            <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
              {/* Programme */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                  <Building2 size={14} className="text-[#1400FF]" /> Programme
                </label>
                <select
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1400FF]/30"
                  value={attrForm.programId}
                  onChange={e => handleAttrProgramChange(e.target.value)}
                >
                  <option value="">— Sélectionner un programme —</option>
                  {attrPrograms.map(p => <option key={p.id} value={p.id}>{p.titre}</option>)}
                </select>
              </div>

              {/* Type de bien */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                  <Home size={14} className="text-[#1400FF]" /> Type de bien
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'PARCELLE', label: 'Parcelle (225 m²)' },
                    { value: 'F3', label: 'Villa F3 (84 m²)' },
                    { value: 'F4', label: 'Villa F4 (99 m²)' },
                    { value: 'F4_R1', label: 'Villa F4 R+1 (135 m²)' },
                    { value: 'F3_RDC', label: 'Villa F3 RDC' },
                    { value: 'F4_RDC', label: 'Villa F4 RDC' },
                  ].map(bt => (
                    <label key={bt.value}
                      className={`flex items-center gap-2 border rounded-xl px-3 py-2.5 cursor-pointer text-sm transition-all ${
                        attrForm.typologie_choisie === bt.value
                          ? 'border-[#1400FF] bg-[#1400FF]/5 text-[#1400FF] font-semibold'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input type="radio" name="attrTypo" value={bt.value}
                        checked={attrForm.typologie_choisie === bt.value}
                        onChange={() => setAttrForm(f => ({ ...f, typologie_choisie: bt.value }))}
                        className="hidden"
                      />
                      <span className={`w-3 h-3 rounded-full border-2 shrink-0 ${attrForm.typologie_choisie === bt.value ? 'bg-[#1400FF] border-[#1400FF]' : 'border-gray-300'}`} />
                      {bt.label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Zone */}
              <div>
                <label className="text-sm font-semibold text-gray-700 flex items-center gap-1.5 mb-2">
                  <Layers size={14} className="text-[#1400FF]" /> Zone préférée
                </label>
                <div className="flex gap-2 flex-wrap">
                  {['A', 'B', 'C', 'D', 'E'].map(z => (
                    <button key={z} type="button"
                      onClick={() => setAttrForm(f => ({ ...f, zone_preference: f.zone_preference === z ? '' : z }))}
                      className={`w-10 h-10 rounded-full border text-sm font-bold transition-all ${
                        attrForm.zone_preference === z
                          ? 'bg-[#1400FF] text-white border-[#1400FF]'
                          : 'border-gray-200 text-gray-600 hover:border-gray-400'
                      }`}
                    >{z}</button>
                  ))}
                </div>
              </div>

              {/* Lot spécifique */}
              <div>
                <label className="text-sm font-semibold text-gray-700 mb-2 block">
                  Lot spécifique <span className="font-normal text-gray-400">(optionnel — réservera le lot)</span>
                </label>
                {attrLoadingLots ? (
                  <div className="text-sm text-muted-foreground animate-pulse">Chargement des lots…</div>
                ) : attrLots.length > 0 ? (
                  <select
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1400FF]/30"
                    value={attrForm.lotId}
                    onChange={e => setAttrForm(f => ({ ...f, lotId: e.target.value }))}
                  >
                    <option value="">— Choisir un lot (facultatif) —</option>
                    {attrLots.map(l => (
                      <option key={l.id} value={l.id}>
                        Lot {l.numero_lot} — Zone {l.zone || '?'} — {l.superficie || l.surface || '?'} m² — {l.prix ? `${Number(l.prix).toLocaleString('fr-FR')} XOF` : ''}
                      </option>
                    ))}
                  </select>
                ) : attrForm.programId ? (
                  <p className="text-sm text-muted-foreground italic">Aucun lot disponible pour ce programme.</p>
                ) : (
                  <p className="text-sm text-muted-foreground italic">Sélectionnez d'abord un programme.</p>
                )}
              </div>

              {/* Confirmation note */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-700">
                <CheckCircle2 size={13} className="inline mr-1 text-blue-500" />
                Le client sera notifié automatiquement par notification dans son espace client.
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
              <button onClick={() => setAttrModalOpen(false)}
                className="flex-1 border border-gray-200 rounded-xl py-2.5 text-sm font-medium hover:bg-gray-50 transition-colors">
                Annuler
              </button>
              <button onClick={handleSaveAttr} disabled={attrSaving || (!attrForm.programId && !attrForm.typologie_choisie)}
                className="flex-1 bg-[#1400FF] hover:bg-[#a02020] text-white rounded-xl py-2.5 text-sm font-bold disabled:opacity-50 transition-colors">
                {attrSaving ? 'Enregistrement…' : 'Confirmer l\'attribution'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk message modal */}
      {bulkMsgOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 p-4"
             onClick={e => { if (e.target === e.currentTarget) setBulkMsgOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="bulk-msg-title" className="bg-white rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <h3 id="bulk-msg-title" className="font-bold text-lg">Message groupé — {selectedIds.size} client(s)</h3>
            <textarea
              className="w-full border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              rows={4}
              placeholder="Écrivez votre message ici..."
              value={bulkMsg}
              onChange={e => setBulkMsg(e.target.value)}
              autoFocus
            />
            <div className="flex gap-3">
              <button
                onClick={handleSendBulkMsg}
                disabled={sendingBulk || !bulkMsg.trim()}
                className="flex-1 bg-[#1400FF] text-white py-2 rounded-lg text-sm font-bold disabled:opacity-50 hover:bg-[#a02020] transition-colors"
              >
                {sendingBulk ? 'Envoi...' : `Envoyer à ${selectedIds.size} client(s)`}
              </button>
              <button onClick={() => setBulkMsgOpen(false)} className="px-4 py-2 border rounded-lg text-sm">Annuler</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDossiersPage;
