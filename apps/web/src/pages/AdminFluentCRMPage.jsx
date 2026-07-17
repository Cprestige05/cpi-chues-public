
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import {
  Search, Users, RefreshCw, Download, Mail, Phone, Tag,
  Loader2, AlertTriangle, ExternalLink, UserCheck, MessageSquare,
  Clock, CheckCircle2, XCircle, Settings
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from 'sonner';

/**
 * AdminFluentCRMPage
 *
 * FluentCRM est un plugin WordPress externe — non intégré directement.
 * Cette page affiche les leads/prospects depuis PocketBase (contact_messages + registrations)
 * et propose des actions CRM internes en attendant une vraie intégration FluentCRM.
 */
const AdminFluentCRMPage = () => {
  const [leads, setLeads]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');

  const fetchLeads = async () => {
    setLoading(true);
    try {
      // Load contact messages (prospects from contact form)
      const [contactMsgs, registrations] = await Promise.all([
        pb.collection('contact_messages').getFullList({
          sort: '-created',
          $autoCancel: false,
        }).catch(() => []),
        pb.collection('registrations').getFullList({
          sort: '-created',
          fields: 'id,created,nom,email,telephone,status,program',
          $autoCancel: false,
        }).catch(() => []),
      ]);

      // Normalize into unified lead format
      const fromContacts = contactMsgs.map(c => ({
        id: `msg_${c.id}`,
        name: c.nom || '—',
        email: c.email || '—',
        phone: c.telephone || '—',
        source: 'Contact Form',
        status: c.status || 'new',
        subject: c.sujet || '',
        message: c.message || '',
        created: c.created,
      }));

      const fromRegs = registrations.map(r => ({
        id: `reg_${r.id}`,
        name: r.nom || '—',
        email: r.email || '—',
        phone: r.telephone || r.phone || '—',
        source: 'Inscription',
        status: r.status || 'pending',
        subject: r.program || 'Programme non défini',
        message: '',
        created: r.created,
      }));

      setLeads([...fromContacts, ...fromRegs]);
    } catch (error) {
      console.error('CRM fetch error:', error);
      toast.error('Erreur lors du chargement des leads.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLeads(); }, []);

  // Status badge helper
  const getStatusBadge = (status, source) => {
    if (source === 'Inscription') {
      switch (status) {
        case 'validated':
        case 'Validé':   return <Badge className="bg-green-100 text-green-800 border-green-200 border text-xs">Validé</Badge>;
        case 'pending':  return <Badge className="bg-amber-100 text-amber-800 border-amber-200 border text-xs">En attente</Badge>;
        case 'rejected': return <Badge className="bg-red-100 text-red-800 border-red-200 border text-xs">Rejeté</Badge>;
        default:         return <Badge variant="outline" className="text-xs">{status}</Badge>;
      }
    }
    // Contact messages
    switch (status) {
      case 'new':         return <Badge className="bg-blue-100 text-blue-800 border-blue-200 border text-xs">Nouveau</Badge>;
      case 'contacted':   return <Badge className="bg-purple-100 text-purple-800 border-purple-200 border text-xs">Contacté</Badge>;
      case 'converted':   return <Badge className="bg-green-100 text-green-800 border-green-200 border text-xs">Converti</Badge>;
      case 'closed':      return <Badge className="bg-gray-100 text-gray-700 border-gray-200 border text-xs">Fermé</Badge>;
      default:            return <Badge variant="outline" className="text-xs">{status || 'Nouveau'}</Badge>;
    }
  };

  const getSourceBadge = (source) => {
    if (source === 'Inscription') {
      return <Badge className="bg-[#8B1A1A]/10 text-[#8B1A1A] border-[#8B1A1A]/20 border text-xs">Inscription</Badge>;
    }
    return <Badge className="bg-[#C8A96E]/10 text-[#8B7020] border-[#C8A96E]/30 border text-xs">Formulaire</Badge>;
  };

  // Filter leads
  const filtered = leads.filter(l => {
    const q = searchTerm.toLowerCase();
    const matchSearch = !q || l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || l.phone.includes(q);
    const matchStatus = statusFilter === 'all' || l.status === statusFilter;
    const matchSource = sourceFilter === 'all' || l.source === sourceFilter;
    return matchSearch && matchStatus && matchSource;
  });

  const stats = {
    total: leads.length,
    new: leads.filter(l => l.status === 'new' || l.status === 'pending').length,
    converted: leads.filter(l => l.status === 'converted' || l.status === 'validated' || l.status === 'Validé').length,
    contacts: leads.filter(l => l.source === 'Contact Form').length,
    inscriptions: leads.filter(l => l.source === 'Inscription').length,
  };

  const handleExportCSV = () => {
    if (!filtered.length) { toast.error('Aucune donnée à exporter.'); return; }
    const headers = ['Nom', 'Email', 'Téléphone', 'Source', 'Statut', 'Sujet/Programme', 'Date'];
    const rows = filtered.map(l => [
      l.name, l.email, l.phone, l.source, l.status, l.subject,
      new Date(l.created).toLocaleDateString('fr-FR'),
    ]);
    const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `leads_crm_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success(`${filtered.length} lead(s) exporté(s)`);
  };

  return (
    <>
      <Helmet>
        <title>CRM & Leads | CPI Immobilier</title>
      </Helmet>

      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-bold text-foreground mb-1">CRM — Leads & Contacts</h1>
          <p className="text-sm text-muted-foreground">
            Prospects issus du formulaire de contact et des inscriptions CPI
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={fetchLeads} disabled={loading}>
            <RefreshCw size={16} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
          <Button className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white" onClick={handleExportCSV} disabled={!filtered.length}>
            <Download size={16} className="mr-2" /> Exporter CSV
          </Button>
        </div>
      </div>

      <div className="p-8 space-y-6">

        {/* FluentCRM Notice */}
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold text-amber-800 text-sm">Intégration FluentCRM non configurée</p>
            <p className="text-amber-700 text-sm mt-0.5">
              FluentCRM est un plugin WordPress externe. Les leads ci-dessous proviennent directement de la
              plateforme CPI (formulaires de contact + inscriptions). Pour une intégration complète FluentCRM,
              configurez l'API WordPress dans les <strong>Paramètres système</strong>.
            </p>
          </div>
          <Button variant="outline" size="sm" className="border-amber-300 text-amber-700 hover:bg-amber-100 shrink-0" asChild>
            <a href="/superadmin/parametres">
              <Settings size={14} className="mr-1.5" /> Paramètres
            </a>
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total leads', value: stats.total, icon: Users, color: '#8B1A1A' },
            { label: 'En attente', value: stats.new, icon: Clock, color: '#C8A96E' },
            { label: 'Convertis / Validés', value: stats.converted, icon: CheckCircle2, color: '#1A6B3C' },
            { label: 'Via formulaire', value: stats.contacts, icon: MessageSquare, color: '#3B5998' },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label} className="shadow-sm border-border">
              <CardContent className="pt-5 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${color}18` }}>
                    <Icon size={20} style={{ color }} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-2xl font-bold" style={{ color }}>{value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-border shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Rechercher par nom, email, téléphone…"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-9 bg-white"
              />
            </div>
            <Select value={sourceFilter} onValueChange={setSourceFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-white">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les sources</SelectItem>
                <SelectItem value="Contact Form">Formulaire contact</SelectItem>
                <SelectItem value="Inscription">Inscriptions</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px] bg-white">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="new">Nouveau</SelectItem>
                <SelectItem value="pending">En attente</SelectItem>
                <SelectItem value="contacted">Contacté</SelectItem>
                <SelectItem value="converted">Converti</SelectItem>
                <SelectItem value="validated">Validé</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center text-muted-foreground">
              <Loader2 className="animate-spin mb-4 text-[#8B1A1A]" size={32} />
              <p>Chargement des leads…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-16 flex flex-col items-center justify-center text-muted-foreground gap-3">
              <UserCheck size={40} className="opacity-30" />
              <p className="font-medium">Aucun lead trouvé</p>
              <p className="text-sm text-center">Modifiez vos filtres ou attendez de nouveaux contacts.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#3A0E14]/5">
                    <TableHead className="font-semibold">Nom</TableHead>
                    <TableHead className="font-semibold">Contact</TableHead>
                    <TableHead className="font-semibold">Source</TableHead>
                    <TableHead className="font-semibold">Sujet / Programme</TableHead>
                    <TableHead className="font-semibold">Statut</TableHead>
                    <TableHead className="font-semibold">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(lead => (
                    <TableRow key={lead.id} className="hover:bg-muted/30 transition-colors">
                      <TableCell>
                        <p className="font-semibold text-foreground">{lead.name}</p>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0.5 text-sm">
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <Mail size={13} /> {lead.email}
                          </span>
                          {lead.phone && lead.phone !== '—' && (
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                              <Phone size={13} /> {lead.phone}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{getSourceBadge(lead.source)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[180px] truncate">
                        {lead.subject || '—'}
                      </TableCell>
                      <TableCell>{getStatusBadge(lead.status, lead.source)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                        {new Date(lead.created).toLocaleDateString('fr-FR')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="px-4 py-3 border-t border-gray-100 bg-gray-50/50 text-xs text-gray-500">
                {filtered.length} lead(s) affiché(s) sur {leads.length} total
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default AdminFluentCRMPage;
