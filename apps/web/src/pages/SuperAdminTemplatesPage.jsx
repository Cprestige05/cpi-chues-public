import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  LayoutTemplate, Plus, Search, Send, Pencil, Trash2, Eye,
  Loader2, Download, CheckCircle2, RefreshCw, Users, X, Tag,
} from 'lucide-react';
import { toast } from 'sonner';

import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

// ─── Constants ────────────────────────────────────────────────────────────────

const PRIMARY = '#8B1A1A';
const GOLD = '#C8A96E';

const TEMPLATE_TYPES = ['Information', 'Rappel', 'Alerte', 'Validation', 'Rejet'];
const CATEGORIES = ['général', 'documents', 'statut', 'paiement'];

const STATUS_OPTIONS = [
  'Nouveau',
  'En traitement',
  'Pré-approuvé',
  'Accord CBAO',
  'Contrat signé — documents déposés',
  'Commande créée',
];

const ALL_VARIABLES = ['{{nom}}', '{{email}}', '{{programme}}', '{{statut}}', '{{date}}', '{{montant}}', '{{bien}}'];

const TYPE_BADGE_STYLES = {
  Information: 'bg-blue-100 text-blue-800 border-blue-200',
  Rappel:      'bg-amber-100 text-amber-800 border-amber-200',
  Alerte:      'bg-red-100 text-red-800 border-red-200',
  Validation:  'bg-green-100 text-green-800 border-green-200',
  Rejet:       'bg-gray-100 text-gray-700 border-gray-200',
};

const EXAMPLE_VALUES = {
  '{{nom}}':        'Aminata Diallo',
  '{{email}}':      'aminata@example.com',
  '{{programme}}':  'Programme CPI Phase 1',
  '{{statut}}':     'Accord CBAO',
  '{{date}}':       new Date().toLocaleDateString('fr-FR'),
  '{{montant}}':    '7 500 000 FCFA',
  '{{bien}}':       'Villa F3 84m²',
};

const DEFAULT_TEMPLATES = [
  {
    title: 'Dossier reçu',
    subject: 'Votre dossier a bien été reçu',
    body: 'Bonjour {{nom}},\n\nNous confirmons la bonne réception de votre dossier d\'inscription au programme {{programme}}. Notre équipe prendra contact avec vous sous 48h ouvrées pour la suite du traitement.\n\nCordialement,\nL\'équipe CPI Immobilier',
    type: 'Validation',
    category: 'statut',
    variables: '{{nom}}, {{programme}}',
  },
  {
    title: 'Document manquant',
    subject: 'Action requise — Document manquant dans votre dossier',
    body: 'Bonjour {{nom}},\n\nNous avons examiné votre dossier et constatons qu\'un document est manquant pour pouvoir poursuivre le traitement de votre inscription au programme {{programme}}.\n\nMerci de bien vouloir nous faire parvenir les pièces manquantes dans les meilleurs délais.\n\nCordialement,\nL\'équipe CPI Immobilier',
    type: 'Alerte',
    category: 'documents',
    variables: '{{nom}}, {{programme}}',
  },
  {
    title: 'Dossier validé CPI',
    subject: 'Votre dossier a été validé par CPI',
    body: 'Bonjour {{nom}},\n\nNous avons le plaisir de vous informer que votre dossier pour le programme {{programme}} a été validé par nos équipes. Votre statut est maintenant : {{statut}}.\n\nLa prochaine étape concerne l\'accord de votre banque partenaire. Vous serez informé(e) dès que nous aurons une réponse.\n\nCordialement,\nL\'équipe CPI Immobilier',
    type: 'Validation',
    category: 'statut',
    variables: '{{nom}}, {{programme}}, {{statut}}',
  },
  {
    title: 'Accord CBAO reçu',
    subject: 'Bonne nouvelle — Accord de financement reçu',
    body: 'Bonjour {{nom}},\n\nFélicitations ! Nous avons reçu l\'accord de financement de la CBAO pour votre acquisition dans le cadre du programme {{programme}}.\n\nNous allons maintenant préparer votre contrat de réservation. Vous serez contacté(e) prochainement pour la signature.\n\nCordialement,\nL\'équipe CPI Immobilier',
    type: 'Validation',
    category: 'statut',
    variables: '{{nom}}, {{programme}}',
  },
  {
    title: 'Contrat prêt à signer',
    subject: 'Votre contrat de réservation est prêt',
    body: 'Bonjour {{nom}},\n\nVotre contrat de réservation pour le bien {{bien}} dans le cadre du programme {{programme}} est prêt à être signé.\n\nMerci de prendre rendez-vous avec nos équipes pour procéder à la signature. Vous pouvez aussi accéder au contrat directement depuis votre espace client.\n\nCordialement,\nL\'équipe CPI Immobilier',
    type: 'Information',
    category: 'documents',
    variables: '{{nom}}, {{bien}}, {{programme}}',
  },
  {
    title: 'Rappel documents',
    subject: 'Rappel — Pièces justificatives en attente',
    body: 'Bonjour {{nom}},\n\nCeci est un rappel concernant les documents en attente dans votre dossier pour le programme {{programme}}. Sans ces documents, nous ne pouvons pas faire avancer votre dossier.\n\nMerci de les soumettre dès que possible depuis votre espace client.\n\nCordialement,\nL\'équipe CPI Immobilier',
    type: 'Rappel',
    category: 'documents',
    variables: '{{nom}}, {{programme}}',
  },
  {
    title: 'Bienvenue',
    subject: 'Bienvenue chez CPI Immobilier',
    body: 'Bonjour {{nom}},\n\nNous sommes ravis de vous compter parmi nos clients. Votre inscription au programme {{programme}} a bien été enregistrée le {{date}}.\n\nVous pouvez suivre l\'avancement de votre dossier à tout moment depuis votre espace client.\n\nÀ très bientôt,\nL\'équipe CPI Immobilier',
    type: 'Information',
    category: 'général',
    variables: '{{nom}}, {{programme}}, {{date}}',
  },
  {
    title: 'Mise à jour chantier',
    subject: 'Mise à jour — Avancement du chantier {{programme}}',
    body: 'Bonjour {{nom}},\n\nNous souhaitons vous tenir informé(e) de l\'avancement du chantier pour le programme {{programme}}.\n\nLes travaux se déroulent conformément au planning prévu. Nous vous tiendrons régulièrement informé(e) de l\'évolution.\n\nCordialement,\nL\'équipe CPI Immobilier',
    type: 'Information',
    category: 'général',
    variables: '{{nom}}, {{programme}}',
  },
  {
    title: 'Paiement reçu',
    subject: 'Confirmation de réception de votre paiement',
    body: 'Bonjour {{nom}},\n\nNous confirmons la bonne réception de votre paiement d\'un montant de {{montant}} en date du {{date}} pour le programme {{programme}}.\n\nUn reçu officiel vous sera transmis dans votre espace client.\n\nCordialement,\nL\'équipe CPI Immobilier',
    type: 'Validation',
    category: 'paiement',
    variables: '{{nom}}, {{montant}}, {{date}}, {{programme}}',
  },
  {
    title: 'Dossier incomplet',
    subject: 'Votre dossier est incomplet',
    body: 'Bonjour {{nom}},\n\nNous avons le regret de vous informer que votre dossier pour le programme {{programme}} est incomplet. Certaines informations ou pièces justificatives sont manquantes ou incorrectes.\n\nMerci de mettre à jour votre dossier depuis votre espace client dans les 72 heures afin d\'éviter tout retard dans le traitement.\n\nCordialement,\nL\'équipe CPI Immobilier',
    type: 'Alerte',
    category: 'statut',
    variables: '{{nom}}, {{programme}}',
  },
];

// ─── Empty form ────────────────────────────────────────────────────────────────

const EMPTY_FORM = {
  title: '',
  subject: '',
  body: '',
  type: 'Information',
  category: 'général',
  variables: '',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function applyExamples(text) {
  let result = text;
  Object.entries(EXAMPLE_VALUES).forEach(([key, val]) => {
    result = result.replaceAll(key, val);
  });
  return result;
}

function TypeBadge({ type }) {
  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full border font-medium ${TYPE_BADGE_STYLES[type] || 'bg-gray-100 text-gray-700'}`}
    >
      {type}
    </span>
  );
}

function CatBadge({ category }) {
  const styles = {
    documents: 'bg-purple-100 text-purple-800',
    statut:    'bg-blue-100 text-blue-800',
    paiement:  'bg-green-100 text-green-800',
    général:   'bg-gray-100 text-gray-700',
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${styles[category] || 'bg-gray-100 text-gray-700'}`}>
      {category}
    </span>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function SuperAdminTemplatesPage() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('tous');

  // Form modal
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('create'); // 'create' | 'edit'
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // "Utiliser" modal
  const [useOpen, setUseOpen] = useState(false);
  const [useTemplate, setUseTemplate] = useState(null);
  const [useAllClients, setUseAllClients] = useState(true);
  const [useStatuses, setUseStatuses] = useState([]);
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState({ current: 0, total: 0 });

  const bodyTextareaRef = useRef(null);

  // ── Load templates ──────────────────────────────────────────────────────────

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const records = await pb.collection('message_templates').getFullList({
        sort: 'title',
        $autoCancel: false,
      });
      setTemplates(records);

      // Seed defaults if empty
      if (records.length === 0) {
        await seedDefaults();
      }
    } catch (e) {
      console.warn('[Templates] fetch error:', e);
      toast.error('Impossible de charger les modèles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const seedDefaults = async () => {
    try {
      for (const tpl of DEFAULT_TEMPLATES) {
        await pb.collection('message_templates').create(tpl, { $autoCancel: false });
      }
      // Re-fetch after seeding
      const records = await pb.collection('message_templates').getFullList({
        sort: 'title',
        $autoCancel: false,
      });
      setTemplates(records);
      toast.success('10 modèles par défaut créés.');
    } catch (e) {
      console.warn('[Templates] seed error:', e);
    }
  };

  // ── Filtered list ────────────────────────────────────────────────────────────

  const filtered = templates.filter((t) => {
    const matchCat = activeCategory === 'tous' || t.category === activeCategory;
    const matchSearch =
      !searchQuery.trim() ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subject?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  // ── Form helpers ─────────────────────────────────────────────────────────────

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setFormMode('create');
    setEditingId(null);
    setFormOpen(true);
  };

  const openEdit = (tpl) => {
    setForm({
      title:     tpl.title || '',
      subject:   tpl.subject || '',
      body:      tpl.body || '',
      type:      tpl.type || 'Information',
      category:  tpl.category || 'général',
      variables: tpl.variables || '',
    });
    setFormMode('edit');
    setEditingId(tpl.id);
    setFormOpen(true);
  };

  const insertVariable = (v) => {
    const ta = bodyTextareaRef.current;
    if (!ta) {
      setForm((f) => ({ ...f, body: f.body + v }));
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const newBody = form.body.slice(0, start) + v + form.body.slice(end);
    setForm((f) => ({ ...f, body: newBody }));
    setTimeout(() => {
      ta.focus();
      ta.setSelectionRange(start + v.length, start + v.length);
    }, 0);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.subject.trim() || !form.body.trim()) {
      toast.error('Titre, objet et corps sont obligatoires.');
      return;
    }
    setSaving(true);
    try {
      if (formMode === 'create') {
        await pb.collection('message_templates').create(form, { $autoCancel: false });
        toast.success('Modèle créé.');
      } else {
        await pb.collection('message_templates').update(editingId, form, { $autoCancel: false });
        toast.success('Modèle mis à jour.');
      }
      setFormOpen(false);
      fetchTemplates();
    } catch (e) {
      console.error('[Templates] save error:', e);
      toast.error('Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce modèle ?')) return;
    try {
      await pb.collection('message_templates').delete(id, { $autoCancel: false });
      toast.success('Modèle supprimé.');
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (e) {
      toast.error('Erreur lors de la suppression.');
    }
  };

  // ── Use template ─────────────────────────────────────────────────────────────

  const openUse = (tpl) => {
    setUseTemplate(tpl);
    setUseAllClients(true);
    setUseStatuses([]);
    setUseOpen(true);
  };

  const toggleUseStatus = (v) => {
    setUseStatuses((prev) =>
      prev.includes(v) ? prev.filter((s) => s !== v) : [...prev, v],
    );
  };

  const handleSend = async () => {
    if (!useTemplate) return;
    if (!useAllClients && useStatuses.length === 0) {
      toast.error('Sélectionnez au moins un statut ou activez "Tous les clients".');
      return;
    }
    setSending(true);
    setSendProgress({ current: 0, total: 0 });

    try {
      const filter = useAllClients
        ? ''
        : useStatuses.map((s) => `status = '${s.replace(/'/g, "\\'")}'`).join(' || ');
      const result = await pb.collection('registrations').getList(1, 200, {
        filter,
        $autoCancel: false,
      });

      const regs = result.items;
      if (regs.length === 0) {
        toast.info('Aucun destinataire trouvé.');
        setSending(false);
        return;
      }

      const seen = new Set();
      const uniqueUsers = regs.reduce((acc, reg) => {
        const uid = reg.userId || reg.user;
        const fullName = `${reg.firstName || ''} ${reg.lastName || ''}`.trim();
        if (uid && !seen.has(uid)) {
          seen.add(uid);
          acc.push({ uid, fullName, programme: reg.programme || '', status: reg.status || '' });
        }
        return acc;
      }, []);

      const total = uniqueUsers.length;
      setSendProgress({ current: 0, total });

      let ok = 0;
      let err = 0;

      for (let i = 0; i < uniqueUsers.length; i++) {
        const { uid, fullName, programme, status } = uniqueUsers[i];
        setSendProgress({ current: i + 1, total });

        // Replace variables
        const personalBody = useTemplate.body
          .replace(/\{\{nom\}\}/g, fullName)
          .replace(/\{\{programme\}\}/g, programme)
          .replace(/\{\{statut\}\}/g, status)
          .replace(/\{\{date\}\}/g, new Date().toLocaleDateString('fr-FR'))
          .replace(/\{\{email\}\}/g, '')
          .replace(/\{\{montant\}\}/g, '')
          .replace(/\{\{bien\}\}/g, '');

        const personalSubject = useTemplate.subject
          .replace(/\{\{nom\}\}/g, fullName)
          .replace(/\{\{programme\}\}/g, programme);

        try {
          await pb.collection('messages').create(
            {
              client_id: uid,
              sender: 'admin',
              contenu: `${personalSubject}\n\n${personalBody}`,
              read: false,
            },
            { $autoCancel: false },
          );
          await pb.collection('notifications').create(
            {
              userId: uid,
              title: personalSubject,
              message: personalBody,
              type: useTemplate.type || 'Information',
              isRead: false,
            },
            { $autoCancel: false },
          );
          ok++;
        } catch (sendErr) {
          err++;
          console.warn(`[Templates] send error for ${uid}:`, sendErr);
        }
      }

      if (err === 0) {
        toast.success(`Message envoyé à ${ok} client(s).`);
      } else {
        toast.warning(`Envoyé à ${ok} client(s). ${err} erreur(s).`);
      }
      setUseOpen(false);
    } catch (e) {
      console.error('[Templates] send error:', e);
      toast.error("Erreur lors de l'envoi.");
    } finally {
      setSending(false);
      setSendProgress({ current: 0, total: 0 });
    }
  };

  // ── Export ───────────────────────────────────────────────────────────────────

  const handleExport = () => {
    const data = templates.map(({ id, created, updated, collectionId, collectionName, ...rest }) => rest);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cpi_templates_${Date.now()}.json`;
    a.click();
    toast.success('Export JSON téléchargé.');
  };

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <>
      <Helmet>
        <title>Modèles | SuperAdmin</title>
      </Helmet>

      <div className="p-6 space-y-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg" style={{ backgroundColor: PRIMARY }}>
              <LayoutTemplate className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold" style={{ color: PRIMARY }}>
                Modèles de messages
              </h1>
              <p className="text-sm text-gray-500">
                Bibliothèque de modèles réutilisables pour vos communications
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleExport} className="gap-1.5">
              <Download className="w-4 h-4" />
              Export JSON
            </Button>
            <Button
              onClick={openCreate}
              className="text-white gap-1.5"
              style={{ backgroundColor: PRIMARY }}
            >
              <Plus className="w-4 h-4" />
              Nouveau modèle
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          {/* Category tabs */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
            {['tous', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize ${
                  activeCategory === cat
                    ? 'bg-white shadow-sm text-gray-900'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              className="pl-9"
              placeholder="Rechercher un modèle…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <span className="text-sm text-gray-500 ml-auto">
            {filtered.length} modèle(s)
          </span>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-400 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Chargement…
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400 gap-2">
            <LayoutTemplate className="w-10 h-10 opacity-30" />
            <p className="text-sm">Aucun modèle trouvé</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((tpl) => (
              <Card key={tpl.id} className="border-gray-200 hover:shadow-md transition-shadow flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-sm font-semibold text-gray-800 leading-tight">
                      {tpl.title}
                    </CardTitle>
                    <div className="flex gap-1 shrink-0">
                      <TypeBadge type={tpl.type} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <CatBadge category={tpl.category} />
                    {tpl.variables && (
                      <span className="text-xs text-gray-400 truncate">
                        {tpl.variables.split(',').length} var(s)
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col flex-1 gap-3">
                  {tpl.subject && (
                    <p className="text-xs text-gray-600 font-medium truncate">
                      {tpl.subject}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 line-clamp-3 flex-1">
                    {tpl.body?.slice(0, 100)}{tpl.body?.length > 100 ? '…' : ''}
                  </p>
                  <div className="flex gap-2 pt-2 border-t border-gray-100">
                    <Button
                      size="sm"
                      className="flex-1 text-white text-xs"
                      style={{ backgroundColor: PRIMARY }}
                      onClick={() => openUse(tpl)}
                    >
                      <Send className="w-3 h-3 mr-1" />
                      Utiliser
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="px-2"
                      onClick={() => openEdit(tpl)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="px-2 hover:bg-red-50 hover:border-red-200 hover:text-red-600"
                      onClick={() => handleDelete(tpl.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* ── Form modal (create / edit) ─────────────────────────────────────────── */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle style={{ color: PRIMARY }}>
              {formMode === 'create' ? 'Nouveau modèle' : 'Modifier le modèle'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Title */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                Titre <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="Nom du modèle"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>

            {/* Subject */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                Objet <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="Objet du message"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              />
            </div>

            {/* Type + Category row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">Type</label>
                <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TEMPLATE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1.5 block">Catégorie</label>
                <Select
                  value={form.category}
                  onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Variable insertion buttons */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                Variables disponibles — cliquez pour insérer
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVariable(v)}
                    className="text-xs px-2 py-1 rounded border border-dashed border-gray-300 hover:border-[#C8A96E] hover:bg-amber-50 text-gray-600 hover:text-[#8B1A1A] transition-colors font-mono"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                Corps du message <span className="text-red-500">*</span>
              </label>
              <Textarea
                ref={bodyTextareaRef}
                placeholder="Rédigez votre message ici…"
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                rows={8}
                className="resize-none font-mono text-sm"
              />
            </div>

            {/* Variables list (informational) */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1.5 block">
                <Tag className="w-4 h-4 inline mr-1" />
                Variables utilisées (séparées par des virgules)
              </label>
              <Input
                placeholder="Ex: {{nom}}, {{programme}}"
                value={form.variables}
                onChange={(e) => setForm((f) => ({ ...f, variables: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="text-white"
              style={{ backgroundColor: PRIMARY }}
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Enregistrement…
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  {formMode === 'create' ? 'Créer le modèle' : 'Enregistrer'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── "Utiliser" modal ───────────────────────────────────────────────────── */}
      <Dialog open={useOpen} onOpenChange={setUseOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle style={{ color: PRIMARY }}>
              Envoyer ce message
            </DialogTitle>
          </DialogHeader>

          {useTemplate && (
            <div className="space-y-4 py-2">
              {/* Template info */}
              <div className="flex items-center gap-2">
                <TypeBadge type={useTemplate.type} />
                <CatBadge category={useTemplate.category} />
                <span className="text-sm font-medium text-gray-700 truncate">
                  {useTemplate.title}
                </span>
              </div>

              {/* Recipients filter */}
              <Card className="border-gray-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-gray-700 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Destinataires
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm text-gray-700">Tous les clients</label>
                    <button
                      onClick={() => {
                        setUseAllClients((v) => !v);
                        setUseStatuses([]);
                      }}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        useAllClients ? 'bg-[#8B1A1A]' : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          useAllClients ? 'translate-x-4' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  {!useAllClients && (
                    <div className="space-y-2 pt-2 border-t border-gray-100">
                      <p className="text-xs text-gray-500 font-medium uppercase">Filtrer par statut</p>
                      {STATUS_OPTIONS.map((s) => (
                        <label key={s} className="flex items-center gap-2 cursor-pointer">
                          <Checkbox
                            checked={useStatuses.includes(s)}
                            onCheckedChange={() => toggleUseStatus(s)}
                            className="data-[state=checked]:bg-[#8B1A1A] data-[state=checked]:border-[#8B1A1A]"
                          />
                          <span className="text-sm text-gray-700">{s}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Preview with example values */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-1.5">
                  <Eye className="w-4 h-4" />
                  Aperçu (valeurs exemples)
                </p>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-2">
                  <p className="text-xs font-semibold text-gray-600">
                    Objet : {applyExamples(useTemplate.subject || '')}
                  </p>
                  <div className="border-t border-gray-200 pt-2">
                    <p className="text-xs text-gray-600 whitespace-pre-wrap">
                      {applyExamples(useTemplate.body || '')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Send progress */}
              {sending && sendProgress.total > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span className="flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Envoi en cours…
                    </span>
                    <span>{sendProgress.current} / {sendProgress.total}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="h-2 rounded-full transition-all"
                      style={{
                        width: `${(sendProgress.current / sendProgress.total) * 100}%`,
                        backgroundColor: PRIMARY,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setUseOpen(false)} disabled={sending}>
              Annuler
            </Button>
            <Button
              onClick={handleSend}
              disabled={sending}
              className="text-white"
              style={{ backgroundColor: PRIMARY }}
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Envoi…
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Envoyer le message
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
