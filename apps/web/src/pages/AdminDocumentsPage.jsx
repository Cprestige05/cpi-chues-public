
import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import {
  Plus, Search, Loader2, Download, Trash2, FileText, CheckCircle,
  XCircle, FolderOpen, Folder, ChevronDown, ChevronRight, Users,
  AlertTriangle, RefreshCw, Eye, Upload, FileCheck, FileClock, FileX
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import pb from '@/lib/pocketbaseClient.js';

/* ── Helpers ─────────────────────────────────────────────────────────────── */

function docStatusBadge(statut) {
  if (statut === 'valide')
    return <Badge className="bg-green-100 text-green-700 border-green-200 text-xs border">Validé</Badge>;
  if (statut === 'rejete')
    return <Badge className="bg-red-100 text-red-700 border-red-200 text-xs border">Rejeté</Badge>;
  return <Badge className="bg-orange-100 text-orange-700 border-orange-200 text-xs border">En attente</Badge>;
}

function docIcon(statut) {
  if (statut === 'valide')   return <FileCheck className="w-4 h-4 text-green-600" />;
  if (statut === 'rejete')   return <FileX className="w-4 h-4 text-red-500" />;
  return <FileClock className="w-4 h-4 text-orange-500" />;
}

function exportClientDocsList(clientName, docs) {
  const lines = [
    `Dossier client : ${clientName}`,
    `Exporté le : ${new Date().toLocaleDateString('fr-FR')}`,
    '',
    'Type de document;Statut;Téléversé le;Motif de rejet',
    ...docs.map(d =>
      [
        d.nom || d.type || d.fileType || d.title || '—',
        d.statut || 'en_attente',
        new Date(d.created).toLocaleDateString('fr-FR'),
        d.motif_rejet || '',
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dossier_${clientName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportAllClients(clientGroups) {
  const rows = [];
  clientGroups.forEach(({ clientName, docs }) => {
    docs.forEach(d => {
      rows.push({
        'Client':            clientName,
        'Type document':     d.nom || d.type || d.fileType || d.title || '—',
        'Statut':            d.statut || 'en_attente',
        'Date téléversé':    new Date(d.created).toLocaleDateString('fr-FR'),
        'Motif rejet':       d.motif_rejet || '',
      });
    });
  });
  if (!rows.length) { toast.error('Aucun document à exporter.'); return; }
  const headers = Object.keys(rows[0]);
  const csv = [headers, ...rows.map(r => headers.map(h => `"${String(r[h]).replace(/"/g, '""')}"`))].map(r => r.join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tous_les_dossiers_CPI_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`Export complet — ${rows.length} document(s)`);
}

/* ── ClientFolder component ──────────────────────────────────────────────── */

function ClientFolder({ clientName, clientId, regId, docs, onValidate, onReject, onDelete, onDownload }) {
  const [open, setOpen] = useState(false);
  const total    = docs.length;
  const validated = docs.filter(d => d.statut === 'valide').length;
  const pending   = docs.filter(d => !d.statut || d.statut === 'en_attente').length;
  const rejected  = docs.filter(d => d.statut === 'rejete').length;

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
      {/* Folder header */}
      <button
        className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-gray-50/80 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <div className="w-10 h-10 rounded-lg bg-[#8B1A1A]/10 flex items-center justify-center shrink-0">
          {open
            ? <FolderOpen className="w-5 h-5 text-[#8B1A1A]" />
            : <Folder className="w-5 h-5 text-[#8B1A1A]" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate">{clientName}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {total} document{total !== 1 ? 's' : ''} ·{' '}
            <span className="text-green-600">{validated} validé{validated !== 1 ? 's' : ''}</span>
            {pending > 0 && <span className="text-orange-500"> · {pending} en attente</span>}
            {rejected > 0 && <span className="text-red-500"> · {rejected} rejeté{rejected !== 1 ? 's' : ''}</span>}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {pending > 0 && (
            <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-xs flex items-center justify-center font-bold">{pending}</span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-[#8B1A1A] hover:bg-[#8B1A1A]/10"
            onClick={e => { e.stopPropagation(); exportClientDocsList(clientName, docs); }}
            title="Exporter ce dossier"
          >
            <Download className="w-3.5 h-3.5 mr-1" /> Exporter
          </Button>
          {open ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
        </div>
      </button>

      {/* Document list */}
      {open && (
        <div className="border-t border-gray-100 divide-y divide-gray-50">
          {docs.length === 0 ? (
            <p className="text-center text-gray-400 py-6 text-sm italic">Aucun document dans ce dossier.</p>
          ) : (
            docs.map(doc => (
              <div key={doc.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50/60 transition-colors">
                <div className="shrink-0">{docIcon(doc.statut)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {doc.nom || doc.type || doc.fileType || doc.title || doc.fileName || 'Document'}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Ajouté le {new Date(doc.created).toLocaleDateString('fr-FR')}
                    {doc.motif_rejet && <span className="text-red-500"> · Motif : {doc.motif_rejet}</span>}
                  </p>
                </div>
                <div className="shrink-0">{docStatusBadge(doc.statut)}</div>
                <div className="flex items-center gap-1 shrink-0">
                  {doc.file && (
                    <Button variant="ghost" size="icon" className="w-8 h-8" title="Télécharger" onClick={() => onDownload(doc)}>
                      <Download className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  {(!doc.statut || doc.statut === 'en_attente') && (
                    <>
                      <Button
                        variant="ghost" size="icon" className="w-8 h-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                        title="Valider" onClick={() => onValidate(doc)}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost" size="icon" className="w-8 h-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                        title="Rejeter" onClick={() => onReject(doc)}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost" size="icon" className="w-8 h-8 text-gray-400 hover:text-red-500"
                    title="Supprimer" onClick={() => onDelete(doc)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/* ── Main page ───────────────────────────────────────────────────────────── */

const AdminDocumentsPage = () => {
  const [documents,     setDocuments]     = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [searchTerm,    setSearchTerm]    = useState('');
  const [statusFilter,  setStatusFilter]  = useState('all');
  const [isModalOpen,   setIsModalOpen]   = useState(false);
  const [isSubmitting,  setIsSubmitting]  = useState(false);
  const [selectedFile,  setSelectedFile]  = useState(null);
  const [formData,      setFormData]      = useState({ registrationId: '', type: 'Contrat', notes: '' });

  /* ── Fetch ─────────────────────────────────────────────────────────────── */

  const fetchData = async () => {
    setLoading(true);
    try {
      let docs = [];
      try {
        docs = await pb.collection('documents_client').getFullList({
          sort: '-created',
          expand: 'client_id',
          $autoCancel: false,
        });
      } catch (_) {
        try {
          docs = await pb.collection('documents').getFullList({
            sort: '-created',
            expand: 'userId',
            $autoCancel: false,
          });
        } catch (__) {}
      }
      const regs = await pb.collection('registrations').getFullList({
        sort: 'nom',
        $autoCancel: false,
      }).catch(() => []);

      setDocuments(docs);
      setRegistrations(regs);
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast.error('Erreur lors du chargement des documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const handle = e => {
      if (e.action === 'create')       setDocuments(p => [e.record, ...p]);
      else if (e.action === 'update')  setDocuments(p => p.map(d => d.id === e.record.id ? { ...d, ...e.record } : d));
      else if (e.action === 'delete')  setDocuments(p => p.filter(d => d.id !== e.record.id));
    };
    pb.collection('documents_client').subscribe('*', handle).catch(() => {});
    pb.collection('documents').subscribe('*', handle).catch(() => {});
    return () => {
      pb.collection('documents_client').unsubscribe('*').catch(() => {});
      pb.collection('documents').unsubscribe('*').catch(() => {});
    };
  }, []);

  /* ── Group documents by client ─────────────────────────────────────────── */

  const clientGroups = useMemo(() => {
    // Build a map: clientName → { clientId, regId, docs[] }
    const map = new Map();

    documents.forEach(doc => {
      // Try to find the registration for this document
      const reg = registrations.find(r =>
        r.id === doc.registrationId ||
        r.userId === doc.client_id ||
        r.userId === doc.userId
      );

      const clientName = doc.expand?.client_id?.name
        || doc.expand?.userId?.name
        || reg?.nom || reg?.firstName
        || 'Client inconnu';

      const key = clientName;
      if (!map.has(key)) {
        map.set(key, { clientName, clientId: doc.client_id || doc.userId || '', regId: reg?.id || '', docs: [] });
      }
      map.get(key).docs.push(doc);
    });

    // Also add registrations that have NO docs yet (so their folder still appears)
    registrations.forEach(reg => {
      const clientName = reg.nom || reg.firstName || `Reg ${reg.id.slice(0, 6)}`;
      // Check if any doc belongs to this reg
      const hasDocs = documents.some(d =>
        d.registrationId === reg.id ||
        d.client_id === reg.userId ||
        d.userId === reg.userId
      );
      if (!hasDocs && !map.has(clientName)) {
        map.set(clientName, { clientName, clientId: reg.userId || '', regId: reg.id, docs: [] });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.clientName.localeCompare(b.clientName));
  }, [documents, registrations]);

  /* ── Filtered groups ───────────────────────────────────────────────────── */

  const filteredGroups = useMemo(() => {
    return clientGroups
      .map(group => ({
        ...group,
        docs: group.docs.filter(d => {
          const matchStatus =
            statusFilter === 'all' ||
            (statusFilter === 'en_attente' && (!d.statut || d.statut === 'en_attente')) ||
            (statusFilter === 'valide'     && d.statut === 'valide') ||
            (statusFilter === 'rejete'     && d.statut === 'rejete');
          return matchStatus;
        }),
      }))
      .filter(group => {
        const q = searchTerm.toLowerCase();
        const matchName = !q || group.clientName.toLowerCase().includes(q);
        const matchDocs = group.docs.some(d =>
          (d.nom || d.type || d.title || '').toLowerCase().includes(q)
        );
        // Show group if name matches or any doc matches; also show empty folders when no filter
        return matchName || matchDocs || (!q && statusFilter === 'all');
      });
  }, [clientGroups, searchTerm, statusFilter]);

  /* ── Stats ─────────────────────────────────────────────────────────────── */

  const stats = useMemo(() => ({
    clients:   clientGroups.length,
    total:     documents.length,
    pending:   documents.filter(d => !d.statut || d.statut === 'en_attente').length,
    validated: documents.filter(d => d.statut === 'valide').length,
    rejected:  documents.filter(d => d.statut === 'rejete').length,
  }), [documents, clientGroups]);

  /* ── Actions ───────────────────────────────────────────────────────────── */

  const handleValidate = async (doc) => {
    try {
      await pb.collection('documents_client').update(doc.id, { statut: 'valide' }, { $autoCancel: false });
      setDocuments(p => p.map(d => d.id === doc.id ? { ...d, statut: 'valide' } : d));
      toast.success('Document validé');
    } catch (err) {
      try {
        await pb.collection('documents').update(doc.id, { statut: 'valide' }, { $autoCancel: false });
        setDocuments(p => p.map(d => d.id === doc.id ? { ...d, statut: 'valide' } : d));
        toast.success('Document validé');
      } catch { toast.error('Erreur lors de la validation'); }
    }
  };

  const handleReject = async (doc) => {
    const motif = window.prompt('Motif de rejet (optionnel) :');
    if (motif === null) return;
    try {
      await pb.collection('documents_client').update(doc.id, { statut: 'rejete', motif_rejet: motif }, { $autoCancel: false });
      setDocuments(p => p.map(d => d.id === doc.id ? { ...d, statut: 'rejete', motif_rejet: motif } : d));
      toast.success('Document rejeté');
    } catch {
      toast.error('Erreur lors du rejet');
    }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm('Supprimer ce document ?')) return;
    const col = doc.collectionName || (doc.client_id ? 'documents_client' : 'documents');
    try {
      await pb.collection(col).delete(doc.id, { $autoCancel: false });
      setDocuments(p => p.filter(d => d.id !== doc.id));
      toast.success('Document supprimé');
    } catch {
      try {
        await pb.collection('documents').delete(doc.id, { $autoCancel: false });
        setDocuments(p => p.filter(d => d.id !== doc.id));
        toast.success('Document supprimé');
      } catch { toast.error('Erreur lors de la suppression'); }
    }
  };

  const handleDownload = (doc) => {
    const url = pb.files.getUrl(doc, doc.file);
    window.open(url, '_blank');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) { toast.error('Veuillez sélectionner un fichier'); return; }
    setIsSubmitting(true);
    try {
      const reg = registrations.find(r => r.id === formData.registrationId);
      const userId = reg?.userId || '';
      const nom = `${formData.type} — ${reg?.nom || reg?.firstName || 'Client'}`;

      const data = new FormData();
      data.append('file', selectedFile);
      data.append('nom', nom);
      data.append('type', formData.type);
      data.append('notes', formData.notes);
      if (userId) data.append('client_id', userId);
      if (reg?.id) data.append('registrationId', reg.id);

      try {
        await pb.collection('documents_client').create(data, { $autoCancel: false });
      } catch {
        const fb = new FormData();
        fb.append('file', selectedFile);
        fb.append('fileName', nom);
        fb.append('fileType', formData.type);
        if (userId) fb.append('userId', userId);
        await pb.collection('documents').create(fb, { $autoCancel: false });
      }

      toast.success('Document ajouté avec succès');
      setIsModalOpen(false);
      setSelectedFile(null);
      setFormData({ registrationId: '', type: 'Contrat', notes: '' });
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de l'ajout du document");
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── Render ────────────────────────────────────────────────────────────── */

  return (
    <>
      <Helmet>
        <title>Documents clients | CPI Immobilier</title>
      </Helmet>

      {/* Page header */}
      <div className="bg-white border-b border-border px-8 py-6 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Documents clients</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Chaque client possède son propre dossier. Validez, rejetez ou téléchargez les documents.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            <RefreshCw size={14} className={`mr-1.5 ${loading ? 'animate-spin' : ''}`} /> Actualiser
          </Button>
          <Button
            variant="outline" size="sm"
            onClick={() => exportAllClients(filteredGroups.filter(g => g.docs.length > 0))}
            className="text-[#8B1A1A] border-[#8B1A1A]/30 hover:bg-[#8B1A1A]/5"
          >
            <Download size={14} className="mr-1.5" /> Exporter tout
          </Button>
          <Button onClick={() => setIsModalOpen(true)} className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white" size="sm">
            <Upload size={14} className="mr-1.5" /> Ajouter un document
          </Button>
        </div>
      </div>

      <div className="p-8 space-y-6">

        {/* KPI row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: 'Clients', value: stats.clients, color: '#8B1A1A', icon: Users },
            { label: 'Total docs', value: stats.total, color: '#6B7280', icon: FileText },
            { label: 'En attente', value: stats.pending, color: '#EA580C', icon: FileClock },
            { label: 'Validés', value: stats.validated, color: '#16A34A', icon: FileCheck },
            { label: 'Rejetés', value: stats.rejected, color: '#DC2626', icon: FileX },
          ].map(({ label, value, color, icon: Icon }) => (
            <Card key={label} className="shadow-sm border-gray-200">
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 shrink-0" style={{ color }} />
                  <div>
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="text-xl font-bold" style={{ color }}>{value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <Input
              placeholder="Rechercher un client ou document…"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="en_attente">En attente</SelectItem>
              <SelectItem value="valide">Validé</SelectItem>
              <SelectItem value="rejete">Rejeté</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-gray-500 self-center">
            {filteredGroups.length} dossier{filteredGroups.length !== 1 ? 's' : ''} affiché{filteredGroups.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Client folders */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#8B1A1A]" />
            <p>Chargement des dossiers…</p>
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
            <Folder className="w-12 h-12 opacity-30" />
            <p className="font-medium">Aucun dossier trouvé</p>
            <p className="text-sm">Modifiez vos critères de recherche.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredGroups.map(group => (
              <ClientFolder
                key={group.clientName}
                clientName={group.clientName}
                clientId={group.clientId}
                regId={group.regId}
                docs={group.docs}
                onValidate={handleValidate}
                onReject={handleReject}
                onDelete={handleDelete}
                onDownload={handleDownload}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add document modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Ajouter un document</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Client (Dossier)</Label>
              <Select
                value={formData.registrationId}
                onValueChange={v => setFormData({ ...formData, registrationId: v })}
                required
              >
                <SelectTrigger><SelectValue placeholder="Sélectionner un client" /></SelectTrigger>
                <SelectContent>
                  {registrations.map(r => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.nom || r.firstName || `Dossier ${r.id.slice(0, 6)}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Type de document</Label>
              <Select value={formData.type} onValueChange={v => setFormData({ ...formData, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Convention signée">Convention signée</SelectItem>
                  <SelectItem value="Contrat">Contrat</SelectItem>
                  <SelectItem value="Titre foncier">Titre foncier</SelectItem>
                  <SelectItem value="Relevé bancaire">Relevé bancaire</SelectItem>
                  <SelectItem value="Pièce d'identité">Pièce d'identité</SelectItem>
                  <SelectItem value="Justificatif de revenus">Justificatif de revenus</SelectItem>
                  <SelectItem value="Autre">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Fichier (PDF, JPG, PNG)</Label>
              <Input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={e => e.target.files?.[0] && setSelectedFile(e.target.files[0])}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Notes (optionnel)</Label>
              <Textarea
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Ajouter des notes sur ce document…"
                rows={3}
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={isSubmitting} className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white">
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                Uploader
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AdminDocumentsPage;
