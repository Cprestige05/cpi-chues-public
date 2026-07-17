
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen, Search, Plus, Edit, Trash2, Eye, Download, RefreshCw,
  CheckCircle2, Clock, XCircle, Globe, EyeOff, Image, Tag,
  Calendar, User, MoreHorizontal, FileText, TrendingUp, Star,
  Pin, Send, Filter, ArrowUpRight, AlertCircle
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';

const BURGUNDY = '#8B1A1A';
const GOLD = '#C8A96E';

const slugify = (str = '') =>
  str.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const STATUTS = [
  { key: 'brouillon',  label: 'Brouillon',  color: '#6b7280', bg: '#f9fafb',  icon: FileText },
  { key: 'publie',     label: 'Publié',     color: '#10b981', bg: '#f0fdf4',  icon: Globe },
  { key: 'archive',   label: 'Archivé',    color: '#f59e0b', bg: '#fffbeb',  icon: EyeOff },
  { key: 'programme', label: 'Programmé',  color: '#3b82f6', bg: '#eff6ff',  icon: Clock },
];
const CATEGORIES = ['Annonce', 'Actualité', 'Promotion', 'Événement', 'Mise à jour', 'Communiqué'];
const STATUT_MAP = Object.fromEntries(STATUTS.map(s => [s.key, s]));

/* Aucune donnée demo — toutes les données viennent de PocketBase collection "news" */

function StatutBadge({ statut }) {
  const cfg = STATUT_MAP[statut] || { color: '#6b7280', bg: '#f9fafb', label: statut };
  const Icon = cfg.icon || FileText;
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium" style={{ color: cfg.color, background: cfg.bg }}>
      <Icon size={10} />
      {cfg.label}
    </span>
  );
}

const taClass = "w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/20 focus:border-[#8B1A1A]";

function ArticleForm({ article, onSave, onClose }) {
  const toLines = (val) => {
    if (!val) return '';
    if (Array.isArray(val)) return val.join('\n');
    return String(val);
  };

  const [form, setForm] = useState({
    titre:            article?.titre || '',
    slug:             article?.slug || '',
    categorie:        article?.categorie || 'Actualité',
    statut:           article?.statut || 'brouillon',
    resume:           article?.resume || '',
    contenu:          article?.contenu || '',
    image_couverture: article?.image_couverture || '',
    gallery:          toLines(article?.gallery),
    videos:           toLines(article?.videos),
    tags:             article?.tags?.join(', ') || '',
    epingle:          article?.epingle || false,
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleTitreChange = (e) => {
    const newTitre = e.target.value;
    set('titre', newTitre);
    if (!form.slug || form.slug === slugify(form.titre)) {
      set('slug', slugify(newTitre));
    }
  };

  const previewImages = form.gallery
    .split('\n').map(s => s.trim()).filter(s => s.startsWith('http'));

  return (
    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
      {/* Titre */}
      <div>
        <label className="text-xs font-medium text-gray-600 mb-1 block">Titre *</label>
        <Input value={form.titre} onChange={handleTitreChange} placeholder="Titre de l'article" className="text-sm" />
      </div>

      {/* Slug */}
      <div>
        <label className="text-xs font-medium text-gray-600 mb-1 block">
          Slug (URL) <span className="text-gray-400 font-normal">— généré automatiquement</span>
        </label>
        <Input
          value={form.slug}
          onChange={e => set('slug', slugify(e.target.value))}
          placeholder="ex: lancement-programme-dakar-2026"
          className="text-sm font-mono text-gray-500"
        />
        <p className="text-[11px] text-gray-400 mt-0.5">
          URL publique : /actualites/<span className="font-medium text-gray-500">{form.slug || '…'}</span>
        </p>
      </div>

      {/* Catégorie + Statut */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">Catégorie</label>
          <Select value={form.categorie} onValueChange={v => set('categorie', v)}>
            <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600 mb-1 block">Statut</label>
          <Select value={form.statut} onValueChange={v => set('statut', v)}>
            <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>{STATUTS.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>

      {/* Image de couverture */}
      <div>
        <label className="text-xs font-medium text-gray-600 mb-1 block">
          Image de couverture <span className="text-gray-400 font-normal">(URL)</span>
        </label>
        <Input
          value={form.image_couverture}
          onChange={e => set('image_couverture', e.target.value)}
          placeholder="https://example.com/cover.jpg"
          className="text-sm"
        />
        {form.image_couverture && (
          <img
            src={form.image_couverture}
            alt="aperçu couverture"
            className="mt-2 h-28 w-full object-cover rounded-xl border border-gray-100 shadow-sm"
            onError={e => { e.currentTarget.style.display = 'none'; }}
          />
        )}
      </div>

      {/* Galerie */}
      <div>
        <label className="text-xs font-medium text-gray-600 mb-1 block">
          Galerie photos <span className="text-gray-400 font-normal">— une URL par ligne</span>
        </label>
        <textarea
          value={form.gallery}
          onChange={e => set('gallery', e.target.value)}
          rows={3}
          placeholder={"https://example.com/photo1.jpg\nhttps://example.com/photo2.jpg"}
          className={taClass}
        />
        {previewImages.length > 0 && (
          <div className="flex gap-2 mt-2 flex-wrap">
            {previewImages.slice(0, 5).map((src, i) => (
              <img
                key={i} src={src} alt={`galerie ${i+1}`}
                className="h-14 w-20 object-cover rounded-lg border border-gray-100"
                onError={e => { e.currentTarget.style.display = 'none'; }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Vidéos */}
      <div>
        <label className="text-xs font-medium text-gray-600 mb-1 block">
          Vidéos YouTube / Vimeo <span className="text-gray-400 font-normal">— une URL par ligne</span>
        </label>
        <textarea
          value={form.videos}
          onChange={e => set('videos', e.target.value)}
          rows={2}
          placeholder={"https://www.youtube.com/watch?v=XXXXXXXX\nhttps://vimeo.com/XXXXXXXX"}
          className={taClass}
        />
        <p className="text-[11px] text-gray-400 mt-0.5">Les vidéos s'affichent en bas de l'article sous forme de lecteur intégré.</p>
      </div>

      {/* Résumé */}
      <div>
        <label className="text-xs font-medium text-gray-600 mb-1 block">
          Résumé <span className="text-gray-400 font-normal">(accroche courte)</span>
        </label>
        <textarea value={form.resume} onChange={e => set('resume', e.target.value)}
          rows={2} placeholder="Résumé court affiché dans la liste et en introduction..."
          className={taClass} />
      </div>

      {/* Contenu */}
      <div>
        <label className="text-xs font-medium text-gray-600 mb-1 block">
          Contenu complet <span className="text-gray-400 font-normal">— supporte # et ## pour les titres</span>
        </label>
        <textarea value={form.contenu} onChange={e => set('contenu', e.target.value)}
          rows={8} placeholder={"# Titre principal\n\nVotre paragraphe ici...\n\n## Sous-titre\n\nAutre paragraphe..."}
          className={taClass} />
      </div>

      {/* Tags */}
      <div>
        <label className="text-xs font-medium text-gray-600 mb-1 block">Tags <span className="text-gray-400 font-normal">(séparés par virgule)</span></label>
        <Input value={form.tags} onChange={e => set('tags', e.target.value)} placeholder="programme, villas, dakar..." className="text-sm" />
      </div>

      {/* Épingler */}
      <div className="flex items-center gap-2 pt-1">
        <input type="checkbox" id="epingle" checked={form.epingle} onChange={e => set('epingle', e.target.checked)} className="rounded w-4 h-4 accent-[#8B1A1A]" />
        <label htmlFor="epingle" className="text-sm text-gray-600 cursor-pointer">Épingler cet article en haut de la liste</label>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2 border-t border-gray-100">
        <Button variant="outline" className="flex-1" onClick={onClose}>Annuler</Button>
        <Button
          className="flex-1 text-white"
          style={{ background: BURGUNDY }}
          onClick={() => onSave({
            ...form,
            tags:    form.tags.split(',').map(t => t.trim()).filter(Boolean),
            gallery: form.gallery.split('\n').map(s => s.trim()).filter(Boolean),
            videos:  form.videos.split('\n').map(s => s.trim()).filter(Boolean),
          })}
        >
          {article ? 'Enregistrer les modifications' : "Créer l'article"}
        </Button>
      </div>
    </div>
  );
}

export default function SuperAdminActualitesPage() {
  const { currentUser } = useAuth();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [view, setView] = useState('grid'); // 'grid' | 'list'

  const filtered = articles.filter(a => {
    const matchSearch = !search.trim() || a.titre.toLowerCase().includes(search.toLowerCase()) || a.resume.toLowerCase().includes(search.toLowerCase());
    const matchStatut = statutFilter === 'all' || a.statut === statutFilter;
    const matchCat = categoryFilter === 'all' || a.categorie === categoryFilter;
    return matchSearch && matchStatut && matchCat;
  });

  // Sort: pinned first, then by date
  const sorted = [...filtered].sort((a, b) => {
    if (a.epingle && !b.epingle) return -1;
    if (!a.epingle && b.epingle) return 1;
    return new Date(b.created) - new Date(a.created);
  });

  const kpis = {
    total: articles.length,
    publies: articles.filter(a => a.statut === 'publie').length,
    brouillons: articles.filter(a => a.statut === 'brouillon').length,
    totalVues: articles.reduce((s, a) => s + (a.vues || 0), 0),
  };

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      /* IMPORTANT : le proxy Hostinger bloque sort=-created sur la collection "news"
         (retourne 0 résultats silencieusement). On récupère TOUS les articles sans
         paramètre sort et on trie côté client. */
      const result = await pb.collection('news').getFullList({ $autoCancel: false });

      // Tri côté client : épinglés d'abord, puis par date de création décroissante
      const sorted = [...result].sort((a, b) => {
        if (a.epingle && !b.epingle) return -1;
        if (!a.epingle && b.epingle) return 1;
        return new Date(b.created) - new Date(a.created);
      });

      setArticles(sorted.map(a => ({
        id: a.id, titre: a.titre || 'Sans titre',
        categorie: a.categorie || 'Actualité', statut: a.statut || 'brouillon',
        auteur: a.auteur || 'CPI Admin', resume: a.resume || '',
        contenu: a.contenu || '', vues: a.vues || 0,
        created: a.created, publie_le: a.publie_le || a.created,
        epingle: a.epingle || false, tags: Array.isArray(a.tags) ? a.tags : [],
        slug: a.slug || '',
        image_couverture: a.image_couverture || a.image_url || '',
        gallery: Array.isArray(a.gallery)
          ? a.gallery.filter(Boolean)
          : typeof a.gallery === 'string' && a.gallery.trim()
            ? a.gallery.split('\n').map(s => s.trim()).filter(Boolean)
            : [],
        videos: Array.isArray(a.videos)
          ? a.videos.filter(Boolean)
          : typeof a.videos === 'string' && a.videos.trim()
            ? a.videos.split('\n').map(s => s.trim()).filter(Boolean)
            : [],
      })));
    } catch (err) {
      console.error('[SuperAdminActualites] fetch error:', err);
      setArticles([]); // Pas de fallback demo — montrer l'état vide réel
    }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadArticles(); }, [loadArticles]);

  const handleSave = useCallback(async (data) => {
    const payload = {
      titre: data.titre, categorie: data.categorie, statut: data.statut,
      auteur: currentUser?.name || 'CPI Admin', resume: data.resume,
      contenu: data.contenu, epingle: data.epingle,
      tags:    Array.isArray(data.tags)    ? data.tags    : [],
      gallery: Array.isArray(data.gallery) ? data.gallery : [],
      videos:  Array.isArray(data.videos)  ? data.videos  : [],
      slug: data.slug || slugify(data.titre),
      // Sauvegarder dans les deux champs pour compatibilité PocketBase
      // (le schema peut utiliser image_url ou image_couverture selon la config)
      image_couverture: data.image_couverture || '',
      image_url: data.image_couverture || '',
      publie_le: data.statut === 'publie' ? new Date().toISOString() : null,
    };
    try {
      if (editing) {
        await pb.collection('news').update(editing.id, payload, { $autoCancel: false });
      } else {
        await pb.collection('news').create({ ...payload, vues: 0 }, { $autoCancel: false });
      }
      await loadArticles();
    } catch (e) {
      // Fallback: update local state only
      if (editing) {
        setArticles(prev => prev.map(a => a.id === editing.id ? { ...a, ...data } : a));
      } else {
        setArticles(prev => [{ id: Date.now().toString(), ...data, auteur: currentUser?.name || 'CPI Admin', vues: 0, created: new Date().toISOString() }, ...prev]);
      }
    }
    setShowForm(false);
    setEditing(null);
  }, [editing, currentUser, loadArticles]);

  const handleDelete = useCallback(async (id) => {
    if (!confirm('Supprimer cet article ?')) return;
    try {
      await pb.collection('news').delete(id, { $autoCancel: false });
      setArticles(prev => prev.filter(a => a.id !== id));
    } catch { setArticles(prev => prev.filter(a => a.id !== id)); }
  }, []);

  const handlePublish = useCallback(async (id) => {
    const publie_le = new Date().toISOString();
    try {
      await pb.collection('news').update(id, { statut: 'publie', publie_le }, { $autoCancel: false });
      setArticles(prev => prev.map(a => a.id === id ? { ...a, statut: 'publie', publie_le } : a));
    } catch { setArticles(prev => prev.map(a => a.id === id ? { ...a, statut: 'publie', publie_le } : a)); }
  }, []);

  const togglePin = useCallback(async (id) => {
    const article = articles.find(a => a.id === id);
    const newVal = !article?.epingle;
    try {
      await pb.collection('news').update(id, { epingle: newVal }, { $autoCancel: false });
      setArticles(prev => prev.map(a => a.id === id ? { ...a, epingle: newVal } : a));
    } catch { setArticles(prev => prev.map(a => a.id === id ? { ...a, epingle: newVal } : a)); }
  }, [articles]);

  const exportCSV = () => {
    const rows = [['Titre', 'Catégorie', 'Statut', 'Auteur', 'Vues', 'Date']];
    articles.forEach(a => rows.push([a.titre, a.categorie, a.statut, a.auteur, a.vues, new Date(a.created).toLocaleDateString('fr-FR')]));
    const url = URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' }));
    const el = document.createElement('a'); el.href = url; el.download = 'actualites.csv'; el.click();
  };

  return (
    <div className="min-h-screen bg-gray-50/60 pb-12">
      <Helmet><title>Actualités | CPI SuperAdmin</title></Helmet>

      <div className="px-6 pt-6 pb-4">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="p-2 rounded-xl" style={{ background: `${BURGUNDY}15` }}>
                  <BookOpen size={18} style={{ color: BURGUNDY }} />
                </div>
                <h1 className="text-xl font-bold text-gray-900">Actualités</h1>
              </div>
              <p className="text-sm text-gray-500">Gestion des articles et publications du site</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="gap-2" onClick={exportCSV}>
                <Download size={14} /> Exporter
              </Button>
              <Button size="sm" className="gap-2 text-white" style={{ background: BURGUNDY }}
                onClick={() => { setEditing(null); setShowForm(true); }}>
                <Plus size={14} /> Nouvel article
              </Button>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total articles', value: kpis.total,     icon: FileText,    color: BURGUNDY },
              { label: 'Publiés',        value: kpis.publies,   icon: Globe,       color: '#10b981' },
              { label: 'Brouillons',     value: kpis.brouillons,icon: Edit,        color: '#f59e0b' },
              { label: 'Total vues',     value: kpis.totalVues, icon: TrendingUp,  color: '#3b82f6' },
            ].map((k, i) => (
              <Card key={i} className="shadow-sm border-gray-100">
                <CardContent className="p-5 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl" style={{ background: `${k.color}15` }}>
                    <k.icon size={18} style={{ color: k.color }} />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-gray-900">{k.value}</div>
                    <div className="text-xs text-gray-500">{k.label}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input placeholder="Rechercher un article..." value={search} onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm bg-white" />
            </div>
            <Select value={statutFilter} onValueChange={setStatutFilter}>
              <SelectTrigger className="w-full sm:w-40 h-9 text-sm bg-white"><SelectValue placeholder="Statut" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                {STATUTS.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-44 h-9 text-sm bg-white"><SelectValue placeholder="Catégorie" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes catégories</SelectItem>
                {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="flex gap-1">
              <Button variant={view === 'grid' ? 'default' : 'outline'} size="sm" onClick={() => setView('grid')} className="h-9 px-3">
                ⊞
              </Button>
              <Button variant={view === 'list' ? 'default' : 'outline'} size="sm" onClick={() => setView('list')} className="h-9 px-3">
                ☰
              </Button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Statut quick filters */}
      <div className="px-6 mb-4">
        <div className="flex gap-2 flex-wrap">
          {[{ key: 'all', label: `Tous (${articles.length})`, color: BURGUNDY },
            ...STATUTS.map(s => ({ ...s, label: `${s.label} (${articles.filter(a => a.statut === s.key).length})` }))
          ].map(s => (
            <button key={s.key}
              onClick={() => setStatutFilter(s.key)}
              className="px-3 py-1.5 rounded-full text-xs font-medium transition-all border"
              style={statutFilter === s.key
                ? { background: s.color, color: '#fff', borderColor: s.color }
                : { background: '#fff', color: '#6b7280', borderColor: '#e5e7eb' }
              }
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Articles */}
      <div className="px-6">
        {view === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sorted.length === 0 ? (
              <div className="col-span-full">
                <Card className="shadow-sm border-gray-100">
                  <CardContent className="flex flex-col items-center justify-center py-16 text-gray-400">
                    <BookOpen size={40} className="mb-3 opacity-20" />
                    <p className="text-sm">Aucun article trouvé</p>
                  </CardContent>
                </Card>
              </div>
            ) : sorted.map((a, i) => (
              <motion.div key={a.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="shadow-sm border-gray-100 hover:shadow-md transition-shadow group">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        {a.epingle && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-600">
                            <Pin size={10} /> Épinglé
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">{a.categorie}</span>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            <MoreHorizontal size={14} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="text-sm">
                          <DropdownMenuItem onClick={() => setViewing(a)}><Eye size={13} className="mr-2" /> Aperçu</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setEditing(a); setShowForm(true); }}><Edit size={13} className="mr-2" /> Modifier</DropdownMenuItem>
                          {a.statut !== 'publie' && <DropdownMenuItem onClick={() => handlePublish(a.id)}><Send size={13} className="mr-2" /> Publier</DropdownMenuItem>}
                          <DropdownMenuItem onClick={() => togglePin(a.id)}><Pin size={13} className="mr-2" /> {a.epingle ? 'Désépingler' : 'Épingler'}</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleDelete(a.id)} className="text-red-600"><Trash2 size={13} className="mr-2" /> Supprimer</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <h3 className="font-semibold text-gray-800 text-sm leading-tight mb-2 line-clamp-2">{a.titre}</h3>
                    <p className="text-xs text-gray-500 line-clamp-2 mb-4">{a.resume}</p>

                    <div className="flex items-center justify-between">
                      <StatutBadge statut={a.statut} />
                      <div className="flex items-center gap-3 text-xs text-gray-400">
                        {a.vues > 0 && <span><Eye size={10} className="inline mr-1" />{a.vues}</span>}
                        <span>{new Date(a.created).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</span>
                      </div>
                    </div>

                    {a.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {a.tags.slice(0, 3).map((t, ti) => (
                          <span key={ti} className="px-1.5 py-0.5 bg-gray-100 text-gray-500 text-xs rounded">{t}</span>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <Card className="shadow-sm border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100">
                  {['Titre', 'Catégorie', 'Statut', 'Auteur', 'Vues', 'Date', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((a, i) => (
                  <motion.tr key={a.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                    className="hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        {a.epingle && <Pin size={12} className="text-amber-500 shrink-0" />}
                        <span className="text-sm font-medium text-gray-800 line-clamp-1 max-w-xs">{a.titre}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5"><span className="text-xs text-gray-600">{a.categorie}</span></td>
                    <td className="px-4 py-3.5"><StatutBadge statut={a.statut} /></td>
                    <td className="px-4 py-3.5"><span className="text-xs text-gray-600">{a.auteur}</span></td>
                    <td className="px-4 py-3.5"><span className="text-xs text-gray-600">{a.vues}</span></td>
                    <td className="px-4 py-3.5"><span className="text-xs text-gray-500">{new Date(a.created).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' })}</span></td>
                    <td className="px-4 py-3.5">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setViewing(a)}><Eye size={12} /></Button>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => { setEditing(a); setShowForm(true); }}><Edit size={12} /></Button>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-red-500" onClick={() => handleDelete(a.id)}><Trash2 size={12} /></Button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={v => { if (!v) { setShowForm(false); setEditing(null); } }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifier l\'article' : 'Nouvel article'}</DialogTitle>
          </DialogHeader>
          <ArticleForm article={editing} onSave={handleSave} onClose={() => { setShowForm(false); setEditing(null); }} />
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={!!viewing} onOpenChange={v => !v && setViewing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg">{viewing?.titre}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <StatutBadge statut={viewing.statut} />
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{viewing.categorie}</span>
                {viewing.epingle && <span className="text-xs bg-amber-50 text-amber-600 px-2 py-1 rounded-full flex items-center gap-1"><Pin size={10} /> Épinglé</span>}
              </div>
              <p className="text-sm text-gray-600 italic border-l-2 pl-3" style={{ borderColor: BURGUNDY }}>{viewing.resume}</p>
              {viewing.contenu && (
                <div className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 rounded-lg p-4">{viewing.contenu}</div>
              )}
              <div className="flex items-center gap-4 text-xs text-gray-400 pt-2 border-t">
                <span><User size={10} className="inline mr-1" />{viewing.auteur}</span>
                <span><Calendar size={10} className="inline mr-1" />{new Date(viewing.created).toLocaleDateString('fr-FR', { dateStyle: 'long' })}</span>
                <span><Eye size={10} className="inline mr-1" />{viewing.vues} vues</span>
              </div>
              {viewing.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {viewing.tags.map((t, i) => <span key={i} className="px-2 py-1 bg-gray-100 text-gray-500 text-xs rounded-full">{t}</span>)}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewing(null)}>Fermer</Button>
            {viewing?.statut !== 'publie' && (
              <Button className="text-white" style={{ background: BURGUNDY }} onClick={() => { handlePublish(viewing.id); setViewing(null); }}>
                <Send size={13} className="mr-2" /> Publier
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
