
import React, { useState, useEffect, useCallback } from 'react';
import useEscapeKey from '@/hooks/useEscapeKey.js';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import {
  Search, Eye, Loader2, Filter, MessageSquare, AlertTriangle,
  Download, RefreshCw, Users, UserCheck, UserX, Clock, CheckCircle, Link2, X
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { logDebug, logError, logDataFetch, logPermissionError } from '@/lib/debugUtils.js';
import ClientAvatar from '@/components/ClientAvatar.jsx';
import StatusBadge from '@/components/StatusBadge.jsx';
import SendMessageModal from '@/components/SendMessageModal.jsx';
import { useExport } from '@/hooks/useExport.js';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";

const PER_PAGE = 15;

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="bg-white rounded-xl border border-border p-4 flex items-center gap-4">
    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${color}`}>
      <Icon size={20} />
    </div>
    <div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </div>
  </div>
);

const AdminClientsPage = () => {
  const { isAdmin } = useAuth();

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);

  // Stats
  const [stats, setStats] = useState({ total: 0, nouveaux: 0, enCours: 0, valides: 0 });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [programFilter, setProgramFilter] = useState('all');
  const [programs, setPrograms] = useState([]);

  // Modal State
  const [selectedClient, setSelectedClient] = useState(null);
  const [isMessageOpen, setIsMessageOpen] = useState(false);

  // Link account modal
  const [linkModalOpen, setLinkModalOpen]   = useState(false);
  const [linkTarget, setLinkTarget]         = useState(null);   // registration to link
  const [linkSearch, setLinkSearch]         = useState('');
  const [linkResults, setLinkResults]       = useState([]);
  const [linkSearching, setLinkSearching]   = useState(false);
  useEscapeKey(linkModalOpen, () => setLinkModalOpen(false));
  const [linkSaving, setLinkSaving]         = useState(false);

  const { exportToExcel } = useExport();

  // Link helper — both pages resolve to the same RegistrationDetailPage
  const dossierLink = (reg) =>
    `/admin/inscriptions/${reg.id}`;

  useEffect(() => {
    const loadPrograms = async () => {
      try {
        const records = await pb.collection('programs').getFullList({ sort: 'titre', $autoCancel: false });
        setPrograms(records || []);
      } catch (err) {
        logError('AdminClientsPage', 'Failed to load programs', err);
      }
    };
    loadPrograms();
  }, []);

  const fetchClients = useCallback(async () => {
    logDebug('AdminClientsPage', `Fetching — page ${page}, search=${search}, status=${statusFilter}`);
    setLoading(true);
    setError(null);
    try {
      let filterConditions = [];
      if (search) {
        filterConditions.push(`(firstName ~ "${search}" || lastName ~ "${search}" || email ~ "${search}")`);
      }
      if (statusFilter !== 'all') {
        filterConditions.push(`status = "${statusFilter}"`);
      }
      if (programFilter !== 'all') {
        filterConditions.push(`program ~ "${programFilter}"`);
      }
      const filterString = filterConditions.join(' && ');

      logDataFetch('AdminClientsPage', 'registrations', { filter: filterString, page });
      const result = await pb.collection('registrations').getList(page, PER_PAGE, {
        sort: '-created',
        filter: filterString,
        $autoCancel: false
      });

      const items = result.items || [];

      // Enrich with user account data
      const userIds = [...new Set(items.map(r => r.userId).filter(Boolean))];
      let userMap = {};
      if (userIds.length > 0) {
        try {
          const usersResult = await pb.collection('users').getFullList({
            filter: userIds.map(id => `id = "${id}"`).join(' || '),
            $autoCancel: false
          });
          usersResult.forEach(u => { userMap[u.id] = u; });
        } catch (e) {
          logError('AdminClientsPage', 'Failed to fetch user accounts', e);
        }
      }

      const enriched = items.map(reg => ({
        ...reg,
        userAccount: reg.userId ? (userMap[reg.userId] || null) : null
      }));

      setClients(enriched);
      setTotalItems(result.totalItems || 0);

      // Compute stats from full list only on first page / no filter
      if (page === 1 && !search && statusFilter === 'all' && programFilter === 'all') {
        try {
          const allRegs = await pb.collection('registrations').getFullList({
            fields: 'status',
            $autoCancel: false
          });
          const enCoursStatuses = ['En traitement', 'Pré-approuvé', 'Accord CBAO', 'Virement reçu', 'Contrat signé'];
          const validesStatuses = ['Signé', 'Commande créée', 'Construction en cours'];
          setStats({
            total: allRegs.length,
            nouveaux: allRegs.filter(r => !r.status || r.status === 'Nouveau').length,
            enCours: allRegs.filter(r => enCoursStatuses.some(s => r.status?.includes(s))).length,
            valides: allRegs.filter(r => validesStatuses.some(s => r.status?.includes(s))).length,
          });
        } catch (e) { /* stats optional */ }
      }
    } catch (err) {
      logPermissionError('AdminClientsPage', err);
      setError("Impossible de charger la liste des clients.");
      toast.error("Erreur lors du chargement des clients");
      setClients([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, programFilter, isAdmin]);

  useEffect(() => {
    fetchClients();

    let unsub;
    pb.collection('registrations').subscribe('*', () => {
      fetchClients();
    }).then(u => { unsub = u; }).catch(() => {});

    return () => {
      if (unsub) unsub();
      else pb.collection('registrations').unsubscribe('*').catch(() => {});
    };
  }, [fetchClients]);

  // ── Link account handlers ──
  const handleOpenLink = (client) => {
    setLinkTarget(client);
    setLinkSearch(client.email || '');
    setLinkResults([]);
    setLinkModalOpen(true);
    handleSearchUsers(client.email || '');
  };

  const handleSearchUsers = async (q) => {
    if (!q.trim()) return;
    setLinkSearching(true);
    try {
      const res = await pb.collection('users').getList(1, 10, {
        filter: `email ~ "${q}" || name ~ "${q}"`,
        sort: 'email',
        $autoCancel: false,
      });
      setLinkResults(res.items || []);
    } catch { setLinkResults([]); }
    finally { setLinkSearching(false); }
  };

  const handleConfirmLink = async (userId) => {
    if (!linkTarget || !userId) return;
    setLinkSaving(true);
    try {
      await pb.collection('registrations').update(linkTarget.id, { userId }, { $autoCancel: false });
      // Notify the user
      await pb.collection('notifications').create({
        userId,
        title: '📋 Votre dossier a été lié à votre compte',
        message: 'Votre dossier d\'inscription est maintenant accessible depuis votre tableau de bord.',
        type: 'success', isRead: false,
      }, { $autoCancel: false }).catch(() => {});
      toast.success('Compte utilisateur lié avec succès !');
      setLinkModalOpen(false);
      fetchClients();
    } catch { toast.error('Erreur lors de la liaison'); }
    finally { setLinkSaving(false); }
  };

  const handleExportExcel = () => {
    const dateStr = new Date().toISOString().split('T')[0];
    const data = clients.map(c => ({
      'Nom': `${c.firstName} ${c.lastName}`,
      'Email': c.email || '-',
      'Téléphone': c.phone || '-',
      'Programme': c.program || '-',
      'Type de bien': c.typologie_choisie || '-',
      'Statut': c.status || 'Nouveau',
      'Compte': c.userAccount ? 'Oui' : 'Non',
      'Date inscription': new Date(c.created).toLocaleDateString('fr-FR'),
    }));
    exportToExcel(data, `clients_${dateStr}.xlsx`);
  };

  const totalPages = Math.ceil(totalItems / PER_PAGE);

  return (
    <>
      <Helmet>
        <title>Clients Inscrits | Admin CPI</title>
      </Helmet>

      {/* Header */}
      <div className="bg-white border-b border-border px-6 py-5 sticky top-0 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Clients inscrits</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{totalItems} inscrit(s) enregistré(s)</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={fetchClients} size="sm">
            <RefreshCw size={14} className="mr-2" /> Actualiser
          </Button>
          <Button variant="outline" onClick={handleExportExcel} disabled={clients.length === 0} size="sm">
            <Download size={14} className="mr-2" /> Export Excel
          </Button>
        </div>
      </div>

      <div className="p-6 space-y-6 animate-in fade-in duration-500">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Total inscrits" value={stats.total} color="bg-blue-50 text-blue-600" />
          <StatCard icon={Clock} label="Nouveaux dossiers" value={stats.nouveaux} color="bg-amber-50 text-amber-600" />
          <StatCard icon={Loader2} label="En cours de traitement" value={stats.enCours} color="bg-purple-50 text-purple-600" />
          <StatCard icon={CheckCircle} label="Dossiers validés" value={stats.valides} color="bg-green-50 text-green-600" />
        </div>

        {error && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3"><AlertTriangle size={20} /><p>{error}</p></div>
            <Button onClick={fetchClients} variant="outline" size="sm" className="border-destructive text-destructive">
              <RefreshCw size={14} className="mr-2" /> Réessayer
            </Button>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col xl:flex-row items-start xl:items-center gap-3 bg-white p-4 rounded-xl border border-border shadow-sm">
          <div className="relative w-full xl:w-80 shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <Input
              placeholder="Rechercher par nom, email..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 bg-secondary/50 border-transparent focus-visible:ring-primary"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 w-full">
            <Filter size={16} className="text-muted-foreground hidden xl:block shrink-0" />
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="Nouveau">Nouveau</SelectItem>
                <SelectItem value="En traitement">En traitement</SelectItem>
                <SelectItem value="Pré-approuvé">Pré-approuvé</SelectItem>
                <SelectItem value="Accord CBAO">Accord CBAO</SelectItem>
                <SelectItem value="Virement reçu">Virement reçu</SelectItem>
                <SelectItem value="Contrat signé">Contrat signé</SelectItem>
                <SelectItem value="Signé">Signé</SelectItem>
                <SelectItem value="Commande créée">Commande créée</SelectItem>
                <SelectItem value="Construction en cours">Construction en cours</SelectItem>
                <SelectItem value="Rejeté">Rejeté</SelectItem>
              </SelectContent>
            </Select>
            <Select value={programFilter} onValueChange={(v) => { setProgramFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="Programme" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les programmes</SelectItem>
                {programs.map(prog => (
                  <SelectItem key={prog.id} value={prog.titre}>{prog.titre}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-secondary/50">
                <TableRow>
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Programme</TableHead>
                  <TableHead>Type de bien</TableHead>
                  <TableHead>Statut dossier</TableHead>
                  <TableHead>Compte</TableHead>
                  <TableHead>Date inscription</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <TableRow key={idx}>
                      <TableCell><Skeleton className="w-9 h-9 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="w-28 h-4 mb-1" /><Skeleton className="w-20 h-3" /></TableCell>
                      <TableCell><Skeleton className="w-32 h-3" /></TableCell>
                      <TableCell><Skeleton className="w-28 h-4" /></TableCell>
                      <TableCell><Skeleton className="w-20 h-4" /></TableCell>
                      <TableCell><Skeleton className="w-24 h-6 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="w-16 h-6 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="w-20 h-4" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="w-16 h-8 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : clients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-14 text-muted-foreground">
                      Aucun client trouvé avec ces filtres.
                    </TableCell>
                  </TableRow>
                ) : (
                  clients.map((client) => (
                    <TableRow key={client.id} className="hover:bg-secondary/20 transition-colors">
                      <TableCell>
                        <ClientAvatar name={`${client.firstName} ${client.lastName}`} size="sm" />
                      </TableCell>
                      <TableCell>
                        <Link
                          to={dossierLink(client)}
                          className="font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {client.firstName} {client.lastName}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs text-muted-foreground">{client.email}</div>
                        <div className="text-xs text-muted-foreground">{client.phone}</div>
                      </TableCell>
                      <TableCell className="text-sm font-medium">{client.program || '-'}</TableCell>
                      <TableCell className="text-sm text-muted-foreground capitalize">
                        {client.typologie_choisie?.replace(/_/g, ' ') || '-'}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={client.status || 'Nouveau'} />
                      </TableCell>
                      <TableCell>
                        {client.userAccount ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                            <UserCheck size={12} /> Connecté
                          </span>
                        ) : (
                          <button
                            onClick={() => handleOpenLink(client)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full hover:bg-amber-100 transition-colors"
                            title="Lier à un compte utilisateur"
                          >
                            <Link2 size={12} /> Lier un compte
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(client.created).toLocaleDateString('fr-FR')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" asChild className="text-muted-foreground hover:text-primary" title="Voir le dossier">
                            <Link to={dossierLink(client)}>
                              <Eye size={17} />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setSelectedClient(client); setIsMessageOpen(true); }}
                            className="text-muted-foreground hover:text-blue-600"
                            title="Envoyer un message"
                          >
                            <MessageSquare size={17} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {!loading && totalItems > 0 && (
            <div className="p-4 border-t border-border flex items-center justify-between bg-secondary/10">
              <span className="text-sm text-muted-foreground">
                {((page - 1) * PER_PAGE) + 1}–{Math.min(page * PER_PAGE, totalItems)} sur {totalItems} clients
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                  Précédent
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages}>
                  Suivant
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <SendMessageModal
        isOpen={isMessageOpen}
        onClose={() => setIsMessageOpen(false)}
        client={selectedClient}
      />

      {/* ── Lier un compte utilisateur modal ── */}
      {linkModalOpen && linkTarget && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 p-4"
             onClick={e => { if (e.target === e.currentTarget) setLinkModalOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="link-modal-title" className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#1400FF] to-[#a02020] px-5 py-4 flex items-center justify-between">
              <div>
                <h2 id="link-modal-title" className="text-white font-bold text-base">Lier un compte utilisateur</h2>
                <p className="text-white/70 text-xs mt-0.5">Dossier de <strong className="text-white">{linkTarget.firstName} {linkTarget.lastName}</strong></p>
              </div>
              <button onClick={() => setLinkModalOpen(false)} className="text-white/60 hover:text-white">
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-muted-foreground">
                Recherchez le compte utilisateur à lier à ce dossier. Le client pourra alors accéder à son dossier depuis son tableau de bord.
              </p>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                <input
                  type="text"
                  className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1400FF]/30"
                  placeholder="Email ou nom de l'utilisateur..."
                  value={linkSearch}
                  onChange={e => {
                    setLinkSearch(e.target.value);
                    handleSearchUsers(e.target.value);
                  }}
                />
              </div>

              {/* Results */}
              <div className="max-h-60 overflow-y-auto space-y-2">
                {linkSearching && (
                  <div className="text-center py-4 text-sm text-muted-foreground">
                    <Loader2 size={16} className="inline animate-spin mr-2" /> Recherche…
                  </div>
                )}
                {!linkSearching && linkResults.length === 0 && linkSearch && (
                  <p className="text-sm text-muted-foreground text-center py-4">Aucun compte trouvé</p>
                )}
                {linkResults.map(user => (
                  <div key={user.id}
                    className="flex items-center justify-between p-3 border border-gray-100 rounded-xl hover:border-[#1400FF]/30 hover:bg-[#1400FF]/5 transition-all group"
                  >
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{user.name || user.email}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                      <p className="text-xs text-muted-foreground">Rôle : {user.role || 'user'}</p>
                    </div>
                    <button
                      onClick={() => handleConfirmLink(user.id)}
                      disabled={linkSaving}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1400FF] text-white rounded-lg text-xs font-bold hover:bg-[#a02020] disabled:opacity-50 transition-colors"
                    >
                      {linkSaving ? <Loader2 size={12} className="animate-spin" /> : <Link2 size={12} />}
                      Lier
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-700">
                💡 Si le client n'a pas encore de compte, il devra d'abord s'inscrire sur la plateforme. Son dossier sera ensuite lié automatiquement.
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminClientsPage;
