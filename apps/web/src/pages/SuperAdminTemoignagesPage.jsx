import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Plus, Search, Filter, Eye, Edit2, Trash2, CheckCircle, XCircle, Pin, PinOff, Download, MessageSquare, ThumbsUp, User, Calendar, Home, TrendingUp } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';

const BURGUNDY = '#8B1A1A';
const GOLD = '#C8A96E';

const fadeUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };
const stagger = { visible: { transition: { staggerChildren: 0.07 } } };

const STATUTS = [
  { value: 'en_attente', label: 'En attente', color: 'bg-yellow-900/30 text-yellow-300 border-yellow-700' },
  { value: 'approuve', label: 'Approuvé', color: 'bg-green-900/30 text-green-300 border-green-700' },
  { value: 'rejete', label: 'Rejeté', color: 'bg-red-900/30 text-red-300 border-red-700' },
  { value: 'mis_en_avant', label: 'Mis en avant', color: 'bg-purple-900/30 text-purple-300 border-purple-700' },
];

const CATEGORIES = ['Achat', 'Location', 'Villa', 'Parcelle', 'Programme', 'Investissement', 'Service client'];

const DEMO_TEMOIGNAGES = [
  {
    id: '1', nom: 'Ibrahima Diallo', email: 'ibrahima.d@gmail.com', telephone: '+221 77 123 45 67',
    statut: 'mis_en_avant', note: 5, categorie: 'Programme', epingle: true,
    titre: 'Un accompagnement exceptionnel',
    contenu: "J'ai acquis mon appartement F4 dans le programme Les Résidences du Plateau grâce à l'équipe CPI. Leur professionnalisme et leur réactivité m'ont vraiment impressionné. Je recommande vivement leurs services à toute personne cherchant à investir dans l'immobilier au Sénégal.",
    bien: 'F4 – Les Résidences du Plateau', ville: 'Dakar', date: '2026-03-15', vues: 342, likes: 28,
  },
  {
    id: '2', nom: 'Fatou Ndiaye', email: 'fatou.ndiaye@outlook.com', telephone: '+221 76 987 65 43',
    statut: 'approuve', note: 5, categorie: 'Villa', epingle: false,
    titre: 'La villa de mes rêves enfin trouvée',
    contenu: "Après des mois de recherche, c'est CPI Immobilier qui m'a aidée à trouver la villa parfaite à Almadies. Le suivi du dossier bancaire a été facilité grâce à leur équipe dédiée. Je suis ravie de mon achat.",
    bien: 'Villa T5 – Almadies', ville: 'Dakar', date: '2026-02-28', vues: 215, likes: 19,
  },
  {
    id: '3', nom: 'Moussa Sarr', email: 'm.sarr@entreprise.sn', telephone: '+221 70 456 78 90',
    statut: 'approuve', note: 4, categorie: 'Parcelle', epingle: false,
    titre: 'Excellent rapport qualité-prix',
    contenu: "J'ai acheté une parcelle à Thiès pour construire ma future maison. L'équipe CPI a su répondre à toutes mes questions et m'accompagner tout au long du processus. Les délais ont été respectés et le titre foncier livré dans les temps.",
    bien: 'Parcelle 300m² – Thiès Résidentiel', ville: 'Thiès', date: '2026-01-10', vues: 187, likes: 14,
  },
  {
    id: '4', nom: 'Aïcha Mbaye', email: 'aicha.mbaye@gmail.com', telephone: '+221 78 321 65 87',
    statut: 'en_attente', note: 5, categorie: 'Service client', epingle: false,
    titre: 'Service client au top !',
    contenu: "L'équipe support de CPI est vraiment réactive. J'avais des questions sur mon dossier de financement et ils ont tout clarifié en moins de 24h. C'est rare de trouver ce niveau de service dans le secteur immobilier.",
    bien: 'F3 – Résidence Horizon', ville: 'Saint-Louis', date: '2026-04-01', vues: 0, likes: 0,
  },
  {
    id: '5', nom: 'Ousmane Faye', email: 'o.faye@diaspora.fr', telephone: '+33 6 78 90 12 34',
    statut: 'approuve', note: 4, categorie: 'Investissement', epingle: true,
    titre: 'Investissement depuis la diaspora facilité',
    contenu: "Depuis Paris, j'ai pu investir dans une parcelle à Saly grâce à CPI. Toutes les démarches ont été faites à distance, avec des documents signés électroniquement. Une vraie modernité dans l'immobilier sénégalais !",
    bien: 'Parcelle 500m² – Saly Bord de Mer', ville: 'Saly', date: '2026-03-05', vues: 298, likes: 23,
  },
];

function StarRating({ note, onChange }) {
  const [hovered, setHovered] = useState(null);
  return (
    <div className="flex gap-1">
      {[1,2,3,4,5].map(i => (
        <button key={i} type="button"
          onMouseEnter={() => onChange && setHovered(i)}
          onMouseLeave={() => onChange && setHovered(null)}
          onClick={() => onChange && onChange(i)}
          className={onChange ? 'cursor-pointer' : 'cursor-default'}
        >
          <Star size={16} className={i <= (hovered ?? note) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'} />
        </button>
      ))}
    </div>
  );
}

function StatutBadge({ statut }) {
  const s = STATUTS.find(x => x.value === statut) || STATUTS[0];
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${s.color}`}>{s.label}</span>;
}

function TemoignageForm({ initial, onSave, onClose }) {
  const [form, setForm] = useState(initial || {
    nom: '', email: '', telephone: '', titre: '', contenu: '',
    note: 5, categorie: 'Achat', bien: '', ville: '', statut: 'en_attente', epingle: false,
  });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Nom complet *</label>
          <input value={form.nom} onChange={e => set('nom', e.target.value)}
            className="w-full bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-600/50" />
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Email</label>
          <input value={form.email} onChange={e => set('email', e.target.value)}
            className="w-full bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-600/50" />
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Téléphone</label>
          <input value={form.telephone} onChange={e => set('telephone', e.target.value)}
            className="w-full bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-600/50" />
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Ville</label>
          <input value={form.ville} onChange={e => set('ville', e.target.value)}
            className="w-full bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-600/50" />
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Catégorie</label>
          <select value={form.categorie} onChange={e => set('categorie', e.target.value)}
            className="w-full bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none">
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Statut</label>
          <select value={form.statut} onChange={e => set('statut', e.target.value)}
            className="w-full bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none">
            {STATUTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="text-xs text-gray-400 mb-1 block">Bien immobilier concerné</label>
        <input value={form.bien} onChange={e => set('bien', e.target.value)}
          className="w-full bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-600/50" />
      </div>
      <div>
        <label className="text-xs text-gray-400 mb-1 block">Titre du témoignage *</label>
        <input value={form.titre} onChange={e => set('titre', e.target.value)}
          className="w-full bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-600/50" />
      </div>
      <div>
        <label className="text-xs text-gray-400 mb-1 block">Contenu *</label>
        <textarea rows={4} value={form.contenu} onChange={e => set('contenu', e.target.value)}
          className="w-full bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-yellow-600/50 resize-none" />
      </div>
      <div className="flex items-center justify-between">
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Note</label>
          <StarRating note={form.note} onChange={v => set('note', v)} />
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.epingle} onChange={e => set('epingle', e.target.checked)} className="accent-yellow-500" />
          <span className="text-sm text-gray-300">Épingler</span>
        </label>
      </div>
      <div className="flex gap-3 pt-2">
        <button onClick={() => onSave(form)}
          className="flex-1 py-2 rounded-lg text-sm font-medium text-white" style={{ background: BURGUNDY }}>
          Enregistrer
        </button>
        <button onClick={onClose}
          className="flex-1 py-2 rounded-lg text-sm font-medium text-gray-300 border border-white/10">
          Annuler
        </button>
      </div>
    </div>
  );
}

export default function SuperAdminTemoignagesPage() {
  const [temoignages, setTemoignages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statutFilter, setStatutFilter] = useState('tous');
  const [catFilter, setCatFilter] = useState('tous');
  const [noteFilter, setNoteFilter] = useState(0);
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [usingDemo, setUsingDemo] = useState(false);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    setUsingDemo(false);
    try {
      const res = await pb.collection('testimonials').getList(1, 500, { sort: '-created' });
      setTemoignages(res.items.map(r => ({
        id: r.id, nom: r.nom || r.name || '', email: r.email || '',
        telephone: r.telephone || '', titre: r.titre || r.title || '',
        contenu: r.contenu || r.content || '', note: r.note || r.rating || 5,
        categorie: r.categorie || r.category || 'Achat', bien: r.bien || '',
        ville: r.ville || r.city || '', statut: r.statut || r.status || 'en_attente',
        epingle: r.epingle || r.pinned || false, vues: r.vues || 0, likes: r.likes || 0,
        date: r.created?.slice(0, 10) || new Date().toISOString().slice(0, 10),
      })));
    } catch (err) {
      // Si la collection n'existe pas encore, on démarre avec une liste vide
      // Les données demo ne sont jamais affichées silencieusement
      console.warn('[Témoignages] Collection introuvable ou erreur réseau:', err?.message);
      setTemoignages([]);
      setUsingDemo(true);
    }
    setLoading(false);
  }

  const filtered = temoignages.filter(t => {
    const q = search.toLowerCase();
    if (q && !t.nom.toLowerCase().includes(q) && !t.titre.toLowerCase().includes(q) && !t.contenu.toLowerCase().includes(q)) return false;
    if (statutFilter !== 'tous' && t.statut !== statutFilter) return false;
    if (catFilter !== 'tous' && t.categorie !== catFilter) return false;
    if (noteFilter > 0 && t.note < noteFilter) return false;
    return true;
  });

  const epingles = filtered.filter(t => t.epingle);
  const autres = filtered.filter(t => !t.epingle);
  const sorted = [...epingles, ...autres];

  const kpis = [
    { label: 'Total', value: temoignages.length, icon: MessageSquare, color: BURGUNDY },
    { label: 'Approuvés', value: temoignages.filter(t => t.statut === 'approuve' || t.statut === 'mis_en_avant').length, icon: CheckCircle, color: '#16a34a' },
    { label: 'En attente', value: temoignages.filter(t => t.statut === 'en_attente').length, icon: TrendingUp, color: '#d97706' },
    { label: 'Note moyenne', value: temoignages.length ? (temoignages.reduce((s, t) => s + t.note, 0) / temoignages.length).toFixed(1) : '—', icon: Star, color: GOLD },
  ];

  async function handleSave(form) {
    if (usingDemo) {
      if (editTarget) {
        setTemoignages(prev => prev.map(t => t.id === editTarget.id ? { ...form, id: t.id } : t));
      } else {
        setTemoignages(prev => [{ ...form, id: Date.now().toString(), vues: 0, likes: 0, date: new Date().toISOString().slice(0, 10) }, ...prev]);
      }
    } else {
      try {
        const data = { nom: form.nom, email: form.email, telephone: form.telephone, titre: form.titre, contenu: form.contenu, note: form.note, categorie: form.categorie, bien: form.bien, ville: form.ville, statut: form.statut, epingle: form.epingle };
        if (editTarget) {
          await pb.collection('testimonials').update(editTarget.id, data);
        } else {
          await pb.collection('testimonials').create(data);
        }
        await loadData();
      } catch { }
    }
    setShowForm(false);
    setEditTarget(null);
  }

  async function handleDelete(id) {
    if (!confirm('Supprimer ce témoignage ?')) return;
    if (usingDemo) {
      setTemoignages(prev => prev.filter(t => t.id !== id));
      if (selected?.id === id) setSelected(null);
    } else {
      try { await pb.collection('testimonials').delete(id); await loadData(); } catch { }
    }
  }

  async function handleStatut(id, statut) {
    if (usingDemo) {
      setTemoignages(prev => prev.map(t => t.id === id ? { ...t, statut } : t));
    } else {
      try { await pb.collection('testimonials').update(id, { statut }); await loadData(); } catch { }
    }
  }

  async function handlePin(id) {
    if (usingDemo) {
      setTemoignages(prev => prev.map(t => t.id === id ? { ...t, epingle: !t.epingle } : t));
    } else {
      const t = temoignages.find(x => x.id === id);
      try { await pb.collection('testimonials').update(id, { epingle: !t?.epingle }); await loadData(); } catch { }
    }
  }

  function exportCSV() {
    const headers = ['Nom', 'Email', 'Note', 'Catégorie', 'Titre', 'Statut', 'Ville', 'Date', 'Vues', 'Likes'];
    const rows = filtered.map(t => [t.nom, t.email, t.note, t.categorie, `"${t.titre}"`, t.statut, t.ville, t.date, t.vues, t.likes]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const a = document.createElement('a'); a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = 'temoignages.csv'; a.click();
  }

  return (
    <div className="min-h-screen p-6" style={{ background: '#1C0A10' }}>
      <motion.div initial="hidden" animate="visible" variants={stagger} className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <motion.div variants={fadeUp} className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <MessageSquare size={24} style={{ color: GOLD }} />
              Témoignages & Avis Clients
            </h1>
            <p className="text-sm text-gray-400 mt-1">Gestion des témoignages et avis clients</p>
          </div>
          <div className="flex items-center gap-3">
            {usingDemo && (
              <span className="px-3 py-1 rounded-full text-xs text-yellow-300 border border-yellow-700 bg-yellow-900/20 flex items-center gap-1">
                ⚠️ Collection PocketBase introuvable — aucune donnée réelle
              </span>
            )}
            <button onClick={exportCSV} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm border border-white/10 text-gray-300 hover:bg-white/5">
              <Download size={14} /> Export CSV
            </button>
            <button onClick={() => { setEditTarget(null); setShowForm(true); }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
              style={{ background: BURGUNDY }}>
              <Plus size={14} /> Nouveau témoignage
            </button>
          </div>
        </motion.div>

        {/* KPIs */}
        <motion.div variants={fadeUp} className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {kpis.map((k, i) => (
            <div key={i} className="rounded-xl p-4 border border-white/10" style={{ background: '#2A0A10' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-400">{k.label}</span>
                <k.icon size={16} style={{ color: k.color }} />
              </div>
              <div className="text-2xl font-bold text-white">{k.value}</div>
            </div>
          ))}
        </motion.div>

        {/* Filters */}
        <motion.div variants={fadeUp} className="rounded-xl p-4 border border-white/10 flex flex-wrap gap-3 items-center" style={{ background: '#2A0A10' }}>
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher…"
              className="w-full bg-[#1C0A10] border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none" />
          </div>
          <select value={statutFilter} onChange={e => setStatutFilter(e.target.value)}
            className="bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none">
            <option value="tous">Tous statuts</option>
            {STATUTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
            className="bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none">
            <option value="tous">Toutes catégories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={noteFilter} onChange={e => setNoteFilter(Number(e.target.value))}
            className="bg-[#1C0A10] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none">
            <option value={0}>Toutes notes</option>
            {[5,4,3,2,1].map(n => <option key={n} value={n}>≥ {n} étoile{n > 1 ? 's' : ''}</option>)}
          </select>
          <div className="flex items-center gap-1 border border-white/10 rounded-lg p-1">
            {['grid', 'list'].map(v => (
              <button key={v} onClick={() => setViewMode(v)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${viewMode === v ? 'text-white' : 'text-gray-400'}`}
                style={viewMode === v ? { background: BURGUNDY } : {}}>
                {v === 'grid' ? 'Grille' : 'Liste'}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-48 rounded-xl animate-pulse" style={{ background: '#2A0A10' }} />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="text-center py-16 text-gray-500">Aucun témoignage trouvé</div>
        ) : viewMode === 'grid' ? (
          <motion.div variants={stagger} initial="hidden" animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sorted.map(t => (
              <motion.div key={t.id} variants={fadeUp}
                className={`rounded-xl p-4 border cursor-pointer transition-all hover:scale-[1.01] ${selected?.id === t.id ? 'border-yellow-600/50' : 'border-white/10'}`}
                style={{ background: '#2A0A10' }}
                onClick={() => setSelected(t)}>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white" style={{ background: BURGUNDY }}>
                      {t.nom.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white flex items-center gap-1">
                        {t.nom}
                        {t.epingle && <Pin size={11} className="text-yellow-400" />}
                      </div>
                      <div className="text-xs text-gray-400">{t.ville}</div>
                    </div>
                  </div>
                  <StatutBadge statut={t.statut} />
                </div>
                <StarRating note={t.note} />
                <div className="mt-2 text-sm font-medium text-white truncate">{t.titre}</div>
                <p className="mt-1 text-xs text-gray-400 line-clamp-2">{t.contenu}</p>
                {t.bien && (
                  <div className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                    <Home size={11} /> {t.bien}
                  </div>
                )}
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Eye size={11} /> {t.vues}</span>
                    <span className="flex items-center gap-1"><ThumbsUp size={11} /> {t.likes}</span>
                    <span className="flex items-center gap-1"><Calendar size={11} /> {t.date}</span>
                  </div>
                  <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                    <button onClick={() => handlePin(t.id)} className="p-1 text-gray-400 hover:text-yellow-400">
                      {t.epingle ? <PinOff size={13} /> : <Pin size={13} />}
                    </button>
                    <button onClick={() => { setEditTarget(t); setShowForm(true); }} className="p-1 text-gray-400 hover:text-blue-400">
                      <Edit2 size={13} />
                    </button>
                    <button onClick={() => handleDelete(t.id)} className="p-1 text-gray-400 hover:text-red-400">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="rounded-xl border border-white/10 overflow-hidden" style={{ background: '#2A0A10' }}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  {['Client', 'Note', 'Catégorie', 'Titre', 'Statut', 'Date', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs text-gray-400 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map(t => (
                  <tr key={t.id} className="border-b border-white/5 hover:bg-white/5 cursor-pointer"
                    onClick={() => setSelected(t)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: BURGUNDY }}>
                          {t.nom.charAt(0)}
                        </div>
                        <div>
                          <div className="text-white font-medium flex items-center gap-1">
                            {t.nom} {t.epingle && <Pin size={10} className="text-yellow-400" />}
                          </div>
                          <div className="text-gray-500 text-xs">{t.ville}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><StarRating note={t.note} /></td>
                    <td className="px-4 py-3 text-gray-300">{t.categorie}</td>
                    <td className="px-4 py-3 text-gray-300 max-w-[200px] truncate">{t.titre}</td>
                    <td className="px-4 py-3"><StatutBadge statut={t.statut} /></td>
                    <td className="px-4 py-3 text-gray-400">{t.date}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                        <button onClick={() => handleStatut(t.id, t.statut === 'en_attente' ? 'approuve' : 'en_attente')}
                          className="p-1 text-gray-400 hover:text-green-400" title="Approuver/Rejeter">
                          <CheckCircle size={14} />
                        </button>
                        <button onClick={() => handlePin(t.id)} className="p-1 text-gray-400 hover:text-yellow-400">
                          {t.epingle ? <PinOff size={14} /> : <Pin size={14} />}
                        </button>
                        <button onClick={() => { setEditTarget(t); setShowForm(true); }} className="p-1 text-gray-400 hover:text-blue-400">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDelete(t.id)} className="p-1 text-gray-400 hover:text-red-400">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Side panel */}
      <AnimatePresence>
        {selected && (
          <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed inset-y-0 right-0 w-[420px] border-l border-white/10 z-40 overflow-y-auto"
            style={{ background: '#1C0A10' }}>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-white text-lg">Détail témoignage</h2>
                <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-white">
                  <XCircle size={18} />
                </button>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-white" style={{ background: BURGUNDY }}>
                  {selected.nom.charAt(0)}
                </div>
                <div>
                  <div className="text-white font-semibold">{selected.nom}</div>
                  <div className="text-gray-400 text-sm">{selected.email}</div>
                  <div className="text-gray-400 text-sm">{selected.telephone}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <StatutBadge statut={selected.statut} />
                <StarRating note={selected.note} />
                <span className="text-xs text-gray-400">{selected.categorie}</span>
                {selected.epingle && <Pin size={12} className="text-yellow-400" />}
              </div>
              <div className="rounded-lg p-3 border border-white/10" style={{ background: '#2A0A10' }}>
                <div className="text-sm font-semibold text-white mb-1">{selected.titre}</div>
                <p className="text-sm text-gray-300 leading-relaxed">{selected.contenu}</p>
              </div>
              {selected.bien && (
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <Home size={14} style={{ color: GOLD }} />
                  <span>{selected.bien}</span>
                </div>
              )}
              {selected.ville && (
                <div className="text-sm text-gray-400">📍 {selected.ville}</div>
              )}
              <div className="grid grid-cols-3 gap-3">
                {[['Vues', selected.vues, Eye], ['Likes', selected.likes, ThumbsUp], ['Date', selected.date, Calendar]].map(([l, v, I]) => (
                  <div key={l} className="rounded-lg p-3 text-center border border-white/10" style={{ background: '#2A0A10' }}>
                    <I size={14} className="mx-auto mb-1 text-gray-400" />
                    <div className="text-white font-bold text-sm">{v}</div>
                    <div className="text-gray-500 text-xs">{l}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-2 pt-2">
                <div className="text-xs text-gray-400 mb-2 font-medium">Actions rapides</div>
                {[
                  { label: 'Approuver', statut: 'approuve', color: 'text-green-400', icon: CheckCircle },
                  { label: 'Mettre en avant', statut: 'mis_en_avant', color: 'text-purple-400', icon: Star },
                  { label: 'Rejeter', statut: 'rejete', color: 'text-red-400', icon: XCircle },
                ].map(a => (
                  <button key={a.statut} onClick={() => { handleStatut(selected.id, a.statut); setSelected(s => ({ ...s, statut: a.statut })); }}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm border border-white/10 hover:bg-white/5 ${a.color}`}>
                    <a.icon size={14} /> {a.label}
                  </button>
                ))}
                <button onClick={() => { handlePin(selected.id); setSelected(s => ({ ...s, epingle: !s.epingle })); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm border border-white/10 text-yellow-400 hover:bg-white/5">
                  {selected.epingle ? <><PinOff size={14} /> Désépingler</> : <><Pin size={14} /> Épingler</>}
                </button>
                <button onClick={() => { setEditTarget(selected); setShowForm(true); setSelected(null); }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm border border-white/10 text-blue-400 hover:bg-white/5">
                  <Edit2 size={14} /> Modifier
                </button>
                <button onClick={() => handleDelete(selected.id)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm border border-red-900/50 text-red-400 hover:bg-red-900/10">
                  <Trash2 size={14} /> Supprimer
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)' }}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-2xl rounded-xl border border-white/10 p-6 overflow-y-auto max-h-[90vh]"
              style={{ background: '#1C0A10' }}>
              <h2 className="text-lg font-semibold text-white mb-4">
                {editTarget ? 'Modifier le témoignage' : 'Nouveau témoignage'}
              </h2>
              <TemoignageForm initial={editTarget} onSave={handleSave} onClose={() => { setShowForm(false); setEditTarget(null); }} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
