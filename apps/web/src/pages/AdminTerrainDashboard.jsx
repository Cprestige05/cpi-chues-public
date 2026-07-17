
import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { Plus, HardHat, Activity, Building2, Loader2, Search, Download, MapPin, CheckCircle2, Clock, XCircle, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { format, isAfter, subDays, startOfMonth, startOfDay } from 'date-fns';
import { fr } from 'date-fns/locale';

import { useAuth } from '@/contexts/AuthContext.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import pb from '@/lib/pocketbaseClient.js';
import { useDebounce } from '@/hooks/useDebounce.js';
import { useExport } from '@/hooks/useExport.js';
import ParcelMap from '@/components/ParcelMap.jsx';

const STATUT_PARCELLE = {
  disponible: { label: 'Disponible', cls: 'bg-emerald-100 text-emerald-700' },
  reserve:    { label: 'Réservé',    cls: 'bg-amber-100 text-amber-700' },
  vendu:      { label: 'Vendu',      cls: 'bg-gray-100 text-gray-500' },
};

const AdminTerrainDashboard = () => {
  const { currentUser, isAgentTerrain, isAdmin, isSuperAdmin } = useAuth();
  const [updates, setUpdates] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active tab
  const [activeTab, setActiveTab] = useState('chantier'); // 'chantier' | 'parcelles'

  // Parcelles state
  const [parcelles, setParcelles]         = useState([]);
  const [parcellesLoading, setParcellesLoading] = useState(false);
  const [parcellesTotal, setParcellesTotal]     = useState(0);
  const [parcellesPage, setParcellesPage]       = useState(1);
  const [parcellesSearch, setParcellesSearch]   = useState('');
  const [parcellesStatut, setParcellesStatut]   = useState('__all__');
  const PARCELLES_PER_PAGE = 50;

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [phaseFilter, setPhaseFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [programFilter, setProgramFilter] = useState('all');

  const { exportToCSV, exportToExcel } = useExport();

  const [formData, setFormData] = useState({
    programId: '',
    etape: 'gros_oeuvre',
    pourcentage: 0,
    titre: '',
    description: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        let filter = '';
        if (isAgentTerrain && !isAdmin && !isSuperAdmin) {
          filter = `publishedBy = "${currentUser.id}"`;
        }

        const [updatesRes, programsRes] = await Promise.all([
          pb.collection('construction_updates').getFullList({ filter, sort: '-created', $autoCancel: false }),
          pb.collection('programs').getFullList({ sort: '-created', $autoCancel: false })
        ]);

        setUpdates(updatesRes);
        setPrograms(programsRes);
      } catch (error) {
        console.error('Error fetching terrain data:', error);
        toast.error('Erreur lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    pb.collection('construction_updates').subscribe('*', (e) => {
      if (isAgentTerrain && !isAdmin && !isSuperAdmin && e.record.publishedBy !== currentUser.id) return;

      if (e.action === 'create') {
        setUpdates(prev => [e.record, ...prev]);
      } else if (e.action === 'update') {
        setUpdates(prev => prev.map(u => u.id === e.record.id ? e.record : u));
      } else if (e.action === 'delete') {
        setUpdates(prev => prev.filter(u => u.id !== e.record.id));
      }
    });

    return () => {
      pb.collection('construction_updates').unsubscribe('*');
    };
  }, [currentUser, isAgentTerrain, isAdmin, isSuperAdmin]);

  /* ── Fetch parcelles ───────────────────────────────── */
  useEffect(() => {
    if (activeTab !== 'parcelles') return;
    let ok = true;
    setParcellesLoading(true);
    const filters = ['(typologie = "PARCELLE_225" || typologie = "PARCELLE_200")'];
    if (parcellesStatut !== '__all__') filters.push(`statut = "${parcellesStatut}"`);
    if (parcellesSearch) filters.push(`numero_lot ~ "${parcellesSearch}"`);
    pb.collection('biens').getList(parcellesPage, PARCELLES_PER_PAGE, {
      filter: filters.join(' && '),
      sort: 'numero_lot',
      expand: 'programId',
      $autoCancel: false,
    }).then(r => {
      if (!ok) return;
      setParcelles(r.items);
      setParcellesTotal(r.totalItems);
    }).catch(() => {}).finally(() => { if (ok) setParcellesLoading(false); });
    return () => { ok = false; };
  }, [activeTab, parcellesPage, parcellesSearch, parcellesStatut]);

  const filteredUpdates = useMemo(() => {
    return updates.filter(update => {
      const searchLower = debouncedSearch.toLowerCase();
      const matchesSearch = !debouncedSearch ||
        (update.titre || update.title || '').toLowerCase().includes(searchLower) ||
        (update.programName || '').toLowerCase().includes(searchLower) ||
        (update.description || '').toLowerCase().includes(searchLower);

      const matchesPhase = phaseFilter === 'all' || (update.etape || update.phase) === phaseFilter;
      const matchesProgram = programFilter === 'all' || update.programId === programFilter;

      let matchesDate = true;
      if (dateFilter !== 'all') {
        const updateDate = new Date(update.created);
        const now = new Date();
        if (dateFilter === 'today') {
          matchesDate = isAfter(updateDate, startOfDay(now));
        } else if (dateFilter === 'week') {
          matchesDate = isAfter(updateDate, subDays(now, 7));
        } else if (dateFilter === 'month') {
          matchesDate = isAfter(updateDate, startOfMonth(now));
        }
      }

      return matchesSearch && matchesPhase && matchesProgram && matchesDate;
    });
  }, [updates, debouncedSearch, phaseFilter, dateFilter, programFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const selectedProgram = programs.find(p => p.id === formData.programId);

      let orderId = null;
      if (selectedProgram) {
        try {
          const order = await pb.collection('orders').getFirstListItem(
            `programId = "${selectedProgram.id}"`, { $autoCancel: false }
          );
          orderId = order.id;
        } catch (e) {
          console.warn('No order found for this program');
        }
      }

      const dataToSave = {
        order_id: orderId || '',
        programId: formData.programId,
        programName: selectedProgram?.titre || 'Programme inconnu',
        etape: formData.etape,
        titre: formData.titre,
        description: formData.description,
        pourcentage: Number(formData.pourcentage),
        publishedBy: currentUser.id,
        isPublished: true
      };

      await pb.collection('construction_updates').create(dataToSave, { $autoCancel: false });

      toast.success('Rapport de chantier soumis avec succès');
      setIsModalOpen(false);
      setFormData({
        programId: '',
        etape: 'gros_oeuvre',
        pourcentage: 0,
        titre: '',
        description: ''
      });
    } catch (error) {
      console.error('Error submitting report:', error);
      toast.error('Erreur lors de la soumission du rapport');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPhaseLabel = (phase) => {
    const phases = {
      'gros_oeuvre': 'Gros Œuvre',
      'second_oeuvre': 'Second Œuvre',
      'finitions': 'Finitions',
      'remise_cles': 'Remise des clés'
    };
    return phases[phase] || phase;
  };

  const getExportData = () => {
    return filteredUpdates.map(u => ({
      'Programme': u.programName || '-',
      'Titre': (u.titre || u.title) || '-',
      'Phase': getPhaseLabel(u.etape || u.phase),
      'Avancement (%)': (u.pourcentage || u.progressPercent) || 0,
      'Date': new Date(u.created).toLocaleDateString('fr-FR')
    }));
  };

  const handleExportCSV = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    exportToCSV(getExportData(), `terrain_dashboard_${dateStr}.csv`);
  };

  const handleExportExcel = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    exportToExcel(getExportData(), `terrain_dashboard_${dateStr}.xlsx`);
  };

  /* ── Update parcelle statut quickly ───── */
  const handleParcelleStatut = async (id, newStatut) => {
    try {
      await pb.collection('biens').update(id, { statut: newStatut }, { $autoCancel: false });
      setParcelles(prev => prev.map(p => p.id === id ? { ...p, statut: newStatut } : p));
      toast.success('Statut mis à jour');
    } catch {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  // KPIs based on all data
  const rapportsSoumis = updates.length;
  const avancementMoyen = rapportsSoumis > 0
    ? Math.round(updates.reduce((acc, u) => acc + (u.pourcentage || u.progressPercent || 0), 0) / rapportsSoumis)
    : 0;
  const programmesActifs = new Set(updates.map(u => u.programId)).size;

  return (
    <>
      <Helmet>
        <title>Espace Terrain | Admin CPI</title>
      </Helmet>

      <div className="bg-white border-b border-border px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between sticky top-0 z-10 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Terrain — Parcelles</h1>
          <p className="text-muted-foreground text-sm mt-1">Inventaire des parcelles et suivi chantier</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {activeTab === 'chantier' && (
            <>
              <Button variant="outline" onClick={handleExportCSV} disabled={filteredUpdates.length === 0}>
                <Download className="mr-2 h-4 w-4" /> Export CSV
              </Button>
              <Button variant="outline" onClick={handleExportExcel} disabled={filteredUpdates.length === 0}>
                <Download className="mr-2 h-4 w-4" /> Export Excel
              </Button>
              <Button onClick={() => setIsModalOpen(true)} className="gap-2">
                <Plus size={16} /> Nouveau Rapport
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-border px-8 flex gap-0">
        {[
          { key: 'parcelles', label: 'Inventaire des parcelles', icon: MapPin },
          { key: 'chantier',  label: 'Suivi chantier',           icon: HardHat },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 transition-all ${
              activeTab === key
                ? 'border-[#8B1A1A] text-[#8B1A1A]'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <div className="p-8 space-y-8">

        {/* ══ TAB: INVENTAIRE DES PARCELLES ══════════════════════════════ */}
        {activeTab === 'parcelles' && (
          <div className="space-y-6">
            {/* Stats rapides */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Total parcelles', value: parcellesTotal, color: 'bg-[#8B1A1A]/10 text-[#8B1A1A]', icon: MapPin },
                { label: 'Disponibles',     value: parcelles.filter(p => p.statut === 'disponible').length + (parcellesPage > 1 ? '…' : ''), color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
                { label: 'Réservés/Vendus', value: parcelles.filter(p => p.statut !== 'disponible').length + (parcellesPage > 1 ? '…' : ''), color: 'bg-amber-100 text-amber-700', icon: Clock },
              ].map(({ label, value, color, icon: Icon }) => (
                <Card key={label}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon size={18} /></div>
                    <div><p className="text-xs text-muted-foreground">{label}</p><p className="text-2xl font-bold">{value}</p></div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Filters */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                    <Input placeholder="Rechercher par numéro de lot…" value={parcellesSearch}
                      onChange={e => { setParcellesSearch(e.target.value); setParcellesPage(1); }}
                      className="pl-9" />
                  </div>
                  <div className="flex gap-2">
                    {[{ v: '__all__', l: 'Tous' }, { v: 'disponible', l: 'Disponibles' }, { v: 'reserve', l: 'Réservés' }, { v: 'vendu', l: 'Vendus' }].map(f => (
                      <button key={f.v} onClick={() => { setParcellesStatut(f.v); setParcellesPage(1); }}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${parcellesStatut === f.v ? 'bg-[#8B1A1A] text-white border-[#8B1A1A]' : 'border-gray-200 text-gray-500 hover:border-[#8B1A1A]/40'}`}>
                        {f.l}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 overflow-x-auto">
                {parcellesLoading ? (
                  <div className="flex items-center justify-center h-32"><Loader2 className="animate-spin text-[#8B1A1A]" size={24} /></div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-6">N° Lot</TableHead>
                        <TableHead>Programme</TableHead>
                        <TableHead>Superficie</TableHead>
                        <TableHead>Prix</TableHead>
                        <TableHead>Statut</TableHead>
                        {isSuperAdmin && <TableHead className="text-right pr-6">Changer statut</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parcelles.length === 0 ? (
                        <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground">Aucune parcelle trouvée</TableCell></TableRow>
                      ) : parcelles.map(p => {
                        const sc = STATUT_PARCELLE[p.statut] || STATUT_PARCELLE.disponible;
                        return (
                          <TableRow key={p.id} className="hover:bg-muted/20">
                            <TableCell className="pl-6 font-bold font-mono">{p.numero_lot}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">{p.expand?.programId?.titre || '—'}</TableCell>
                            <TableCell className="text-sm">{p.surface} m²</TableCell>
                            <TableCell className="text-sm font-medium">{Number(p.prix).toLocaleString('fr-SN')} XOF</TableCell>
                            <TableCell>
                              <span className={`text-xs font-bold px-2 py-1 rounded-full ${sc.cls}`}>{sc.label}</span>
                            </TableCell>
                            {isSuperAdmin && (
                              <TableCell className="text-right pr-6">
                                <select
                                  value={p.statut}
                                  onChange={e => handleParcelleStatut(p.id, e.target.value)}
                                  className="text-xs border border-border rounded-lg px-2 py-1 bg-background text-foreground"
                                >
                                  <option value="disponible">Disponible</option>
                                  <option value="reserve">Réservé</option>
                                  <option value="vendu">Vendu</option>
                                </select>
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
                {/* Pagination */}
                {parcellesTotal > PARCELLES_PER_PAGE && (
                  <div className="flex items-center justify-between p-4 border-t border-border">
                    <p className="text-xs text-muted-foreground">{parcellesTotal.toLocaleString('fr-FR')} parcelles · Page {parcellesPage} / {Math.ceil(parcellesTotal / PARCELLES_PER_PAGE)}</p>
                    <div className="flex gap-2">
                      <button disabled={parcellesPage === 1} onClick={() => setParcellesPage(p => p - 1)}
                        className="px-3 py-1 text-xs border border-border rounded-lg disabled:opacity-40 hover:bg-muted">Précédent</button>
                      <button disabled={parcellesPage >= Math.ceil(parcellesTotal / PARCELLES_PER_PAGE)} onClick={() => setParcellesPage(p => p + 1)}
                        className="px-3 py-1 text-xs border border-border rounded-lg disabled:opacity-40 hover:bg-muted">Suivant</button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* ══ TAB: SUIVI CHANTIER ════════════════════════════════════════ */}
        {activeTab === 'chantier' && (
        <>
        {/* Interactive Parcel Map */}
        <ParcelMap />

        {/* KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-l-4 border-l-blue-500 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <HardHat size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Rapports Soumis</p>
                <h3 className="text-2xl font-bold text-foreground">{rapportsSoumis}</h3>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-l-4 border-l-emerald-500 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <Activity size={24} />
              </div>
              <div className="w-full">
                <p className="text-sm font-medium text-muted-foreground">Avancement Moyen</p>
                <div className="flex items-center gap-3">
                  <h3 className="text-2xl font-bold text-foreground">{avancementMoyen}%</h3>
                  <Progress value={avancementMoyen} className="h-2 w-24" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500 shadow-sm">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                <Building2 size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Programmes Actifs</p>
                <h3 className="text-2xl font-bold text-foreground">{programmesActifs}</h3>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Table */}
        <Card className="shadow-sm">
          <CardHeader className="bg-muted/30 border-b border-border pb-4">
            <div className="flex flex-col lg:flex-row gap-4 justify-between">
              <CardTitle className="text-lg whitespace-nowrap pt-2">Rapports de Chantier ({filteredUpdates.length})</CardTitle>
              <div className="flex flex-col md:flex-row gap-4 w-full lg:w-auto">
                <div className="relative flex-1 md:w-64 lg:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                  <Input 
                    placeholder="Rechercher un rapport..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10 bg-background"
                  />
                </div>
                
                <div className="flex gap-2 flex-wrap sm:flex-nowrap">
                  <Select value={phaseFilter} onValueChange={setPhaseFilter}>
                    <SelectTrigger className="w-[140px] bg-background">
                      <SelectValue placeholder="Phase" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Toutes phases</SelectItem>
                      <SelectItem value="gros_oeuvre">Gros Œuvre</SelectItem>
                      <SelectItem value="second_oeuvre">Second Œuvre</SelectItem>
                      <SelectItem value="finitions">Finitions</SelectItem>
                      <SelectItem value="remise_cles">Remise des clés</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={programFilter} onValueChange={setProgramFilter}>
                    <SelectTrigger className="w-[160px] bg-background">
                      <SelectValue placeholder="Programme" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous programmes</SelectItem>
                      {programs.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.titre}</SelectItem>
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
                  <TableHead className="pl-6">Programme</TableHead>
                  <TableHead>Titre du rapport</TableHead>
                  <TableHead>Phase</TableHead>
                  <TableHead>Avancement</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center">
                      <Loader2 className="animate-spin mx-auto text-primary" size={24} />
                    </TableCell>
                  </TableRow>
                ) : filteredUpdates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                      Aucun rapport de chantier trouvé.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUpdates.map((update) => (
                    <TableRow key={update.id} className="hover:bg-muted/20 transition-colors">
                      <TableCell className="pl-6 font-medium">{update.programName}</TableCell>
                      <TableCell>{update.titre || update.title}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-normal bg-muted">
                          {getPhaseLabel(update.etape || update.phase)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3 max-w-[150px]">
                          <Progress value={(update.pourcentage || update.progressPercent) || 0} className="h-2" />
                          <span className="text-xs font-medium text-muted-foreground w-8">
                            {(update.pourcentage || update.progressPercent) || 0}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {format(new Date(update.created), "d MMM yyyy", { locale: fr })}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        </>
        )} {/* end chantier tab */}
      </div>

      {/* Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Soumettre un rapport de chantier</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Programme</Label>
              <Select value={formData.programId} onValueChange={v => setFormData({...formData, programId: v})} required>
                <SelectTrigger><SelectValue placeholder="Sélectionner un programme" /></SelectTrigger>
                <SelectContent>
                  {programs.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Titre du rapport</Label>
              <Input
                placeholder="Ex: Coulage des fondations Lot A"
                value={formData.titre}
                onChange={e => setFormData({...formData, titre: e.target.value})}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Phase actuelle</Label>
                <Select value={formData.etape} onValueChange={v => setFormData({...formData, etape: v})} required>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gros_oeuvre">Gros Œuvre</SelectItem>
                    <SelectItem value="second_oeuvre">Second Œuvre</SelectItem>
                    <SelectItem value="finitions">Finitions</SelectItem>
                    <SelectItem value="remise_cles">Remise des clés</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Avancement (%)</Label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.pourcentage}
                  onChange={e => setFormData({...formData, pourcentage: e.target.value})}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Description détaillée</Label>
              <Textarea 
                placeholder="Décrivez les travaux effectués..." 
                value={formData.description} 
                onChange={e => setFormData({...formData, description: e.target.value})} 
                rows={4}
                required
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-primary text-primary-foreground">
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Soumettre le rapport
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AdminTerrainDashboard;
