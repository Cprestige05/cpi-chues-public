import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { slugifyProgram } from '@/lib/utils.js';
import { Helmet } from 'react-helmet';
import { motion, useInView, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import {
  MapPin, Maximize, Home, Layers, Map, ChevronLeft, ChevronRight,
  ArrowLeft, X, AlertCircle, ShoppingCart, Search, CheckCircle2, Star,
  Building2, TreePine, Droplets, Zap, Shield, ShieldCheck, Phone, Mail, ArrowRight,
  Calendar, Award, Users, Grid3X3, List, TrendingUp, Navigation,
  Download, FileText, Quote, Calculator, Eye, Image, Landmark,
  Hammer, Leaf, Wrench, Clock, Plane, Car, Church, GraduationCap,
  Hospital, Store, ChevronDown,
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PaginationSimple from '@/components/PaginationSimple.jsx';

/* ─── animation helpers ─── */
const ease = [0.22, 1, 0.36, 1];
const fadeUp    = { hidden:{opacity:0,y:28}, visible:{opacity:1,y:0,transition:{duration:0.55,ease}} };
const fadeIn    = { hidden:{opacity:0},      visible:{opacity:1,transition:{duration:0.45}} };
const stagger   = { visible:{transition:{staggerChildren:0.08}} };
const slideL    = { hidden:{opacity:0,x:-36}, visible:{opacity:1,x:0,transition:{duration:0.55,ease}} };

function parseVideoUrl(url) {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}
const slideR    = { hidden:{opacity:0,x:36},  visible:{opacity:1,x:0,transition:{duration:0.55,ease}} };

/* ─── safe string ─── */
const str = v => (v == null || typeof v === 'object') ? '' : String(v);

/* ─── status config ─── */
const STATUT = {
  disponible:{ label:'Disponible', bg:'bg-emerald-500', light:'bg-emerald-50', text:'text-emerald-700', ring:'ring-emerald-200' },
  reserve:   { label:'Réservé',    bg:'bg-amber-500',   light:'bg-amber-50',   text:'text-amber-700',   ring:'ring-amber-200'   },
  vendu:     { label:'Vendu',      bg:'bg-red-500',     light:'bg-red-50',     text:'text-red-700',     ring:'ring-red-200'     },
  livre:     { label:'Livré',      bg:'bg-slate-500',   light:'bg-slate-50',   text:'text-slate-700',   ring:'ring-slate-200'   },
  construit: { label:'Construit',  bg:'bg-indigo-500',  light:'bg-indigo-50',  text:'text-indigo-700',  ring:'ring-indigo-200'  },
};

/* ─── gallery categories ─── */
const GCATS = [
  { key:'tous',         label:'Tous',         Icon:Image     },
  { key:'vue_generale', label:'Vue générale', Icon:Eye       },
  { key:'villas',       label:'Villas',       Icon:Home      },
  { key:'parcelles',    label:'Parcelles',    Icon:Layers    },
  { key:'chantier',     label:'Chantier',     Icon:Hammer    },
  { key:'environnement',label:'Environnement',Icon:Leaf      },
  { key:'equipements',  label:'Équipements',  Icon:Wrench    },
];

/* ─── reusable components ─── */
const Sec = ({children, variants=fadeUp, className='', delay=0}) => {
  const ref = useRef(null);
  const inV = useInView(ref,{once:true,margin:'-60px'});
  return (
    <motion.div ref={ref} variants={variants} initial="hidden"
      animate={inV?'visible':'hidden'} transition={{delay}} className={className}>
      {children}
    </motion.div>
  );
};

const SecTitle = ({eyebrow,title,sub,center=false,light=false}) => (
  <div className={center?'text-center':''}>
    <span className={`inline-block text-xs font-bold uppercase tracking-[.2em] mb-2 ${light?'text-[#D38918]':'text-[#1400FF]'}`}>{eyebrow}</span>
    <h2 className={`text-2xl md:text-3xl font-black mb-2 leading-tight ${light?'text-white':'text-[#150E3D]'}`}>{title}</h2>
    {sub && <p className={`text-sm mt-1 mb-3 ${light?'text-white/60':'text-gray-500'}`}>{sub}</p>}
    <div className={`h-1 w-10 rounded-full bg-[#D38918] ${center?'mx-auto':''}`}/>
  </div>
);

const Counter = ({to,suffix='',duration=1.5}) => {
  const [val,setVal] = useState(0);
  const ref = useRef(null);
  const inV = useInView(ref,{once:true});
  useEffect(()=>{
    if(!inV) return;
    const steps=60; let cur=0; const inc=to/steps;
    const id=setInterval(()=>{ cur+=inc; if(cur>=to){setVal(to);clearInterval(id);}else setVal(Math.floor(cur)); },(duration*1000)/steps);
    return ()=>clearInterval(id);
  },[inV,to,duration]);
  return <span ref={ref}>{val.toLocaleString('fr-FR')}{suffix}</span>;
};

const Stars = ({n=5,size=13}) => (
  <div className="flex gap-0.5">
    {[1,2,3,4,5].map(i=>(
      <Star key={i} size={size} className={i<=n?'text-amber-400':'text-gray-200'} fill={i<=n?'#FBBF24':'#E5E7EB'}/>
    ))}
  </div>
);

const parseJSON = v => {
  try { const p = typeof v==='string'?JSON.parse(v):v; return Array.isArray(p)&&p.length?p:null; } catch { return null; }
};

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════ */
export default function ProgramDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [program,        setProgram]        = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState(null);
  const [allPhotos,      setAllPhotos]      = useState([]);
  const [lightboxOpen,   setLightboxOpen]   = useState(false);
  const [lightboxIndex,  setLightboxIndex]  = useState(0);
  const [updates,        setUpdates]        = useState([]);
  const [updatesMore,    setUpdatesMore]    = useState(false);
  const [updatesLoading, setUpdatesLoading] = useState(false);
  const [updatesPage,    setUpdatesPage]    = useState(1);
  const [pageContent,    setPageContent]    = useState({});
  const [galleryCat,     setGalleryCat]     = useState('tous');
  const [planLb,         setPlanLb]         = useState(false);
  const [biens,          setBiens]          = useState([]);
  const [biensTotal,     setBiensTotal]     = useState(0);
  const [biensPage,      setBiensPage]      = useState(1);
  const [biensFilter,    setBiensFilter]    = useState('');
  const [biensSearch,    setBiensSearch]    = useState('');
  const [biensType,      setBiensType]      = useState('');
  const [biensView,      setBiensView]      = useState('grid');
  const [loadingBiens,   setLoadingBiens]   = useState(true);
  const [biensStats,     setBiensStats]     = useState({});
  const [biensIlotMode, setBiensIlotMode] = useState(true);
  const [selectedIlot,  setSelectedIlot]  = useState(null);
  const [allBiens,      setAllBiens]      = useState([]);
  const [loadingIlots,  setLoadingIlots]  = useState(false);
  const [ilotPage,      setIlotPage]      = useState(0);
  const [simPrix,        setSimPrix]        = useState(3500000);
  const [simApport,      setSimApport]      = useState(20);
  const [simDuree,       setSimDuree]       = useState(10);
  const [activeNav,      setActiveNav]      = useState('');
  const PER = 12;

  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({target:heroRef,offset:['start start','end start']});
  const heroY       = useTransform(scrollYProgress,[0,1],['0%','28%']);
  const heroOpacity = useTransform(scrollYProgress,[0,0.65],[1,0]);

  const mensualite = useMemo(()=>{
    const p = simPrix*(1-simApport/100);
    const r = 7.5/100/12; const n = simDuree*12;
    return r===0 ? p/n : (p*r)/(1-Math.pow(1+r,-n));
  },[simPrix,simApport,simDuree]);

  /* ── fetches ── */
  useEffect(()=>{
    let ok=true;
    setProgram(null);
    setError(null);
    setBiens([]);
    (async()=>{
      setLoading(true);
      for(let i=0;i<3;i++){
        try{
          // Fetch by slug (title match) with fallback to ID for backward compat
          const all = await pb.collection('programs').getFullList({$autoCancel:false});
          const r = all.find(p => slugifyProgram(p.titre || p.title) === slug)
                 || all.find(p => p.id === slug);
          if(!r) throw new Error('not found');
          if(ok){
            setProgram(r);
            setError(null);
            // Redirect old ID-based URLs to the slug URL
            const correctSlug = slugifyProgram(r.titre || r.title);
            if(correctSlug && slug !== correctSlug) {
              navigate(`/programmes/${correctSlug}`, { replace: true });
            }
          }
          break;
        }
        catch{ if(i===2&&ok) setError('Programme introuvable.'); else await new Promise(r=>setTimeout(r,800*(i+1))); }
      }
      if(ok) setLoading(false);
    })();
    return ()=>{ok=false;};
  },[slug]);

  useEffect(()=>{
    if(!program?.id) return;
    pb.collection('pages_content').getFullList({filter:`page_name = "programme_${program.id}"`,sort:'order',$autoCancel:false})
      .then(rs=>{ const m={}; rs.forEach(r=>{ m[r.section_name]=r; }); setPageContent(m); })
      .catch(()=>{});
  },[program?.id]);

  useEffect(()=>{
    if(!program) return;
    let ok=true;
    (async()=>{
      let photos=[];
      try{
        const m=await pb.collection('suivi_chantier').getFullList({filter:`programId="${program.id}"`,$autoCancel:false});
        m.forEach(x=>{ const f=x.fichier||x.image; if(f) photos.push({src:pb.files.getUrl(x,f),caption:str(x.titre)||'Chantier',cat:'chantier'}); });
      }catch{}
      try{
        const u=await pb.collection('program_updates').getFullList({filter:`program="${program.id}"`,$autoCancel:false});
        u.forEach(x=>(x.photos||[]).forEach(p=>photos.push({src:pb.files.getUrl(x,p),caption:str(x.titre)||'Mise à jour',cat:'chantier'})));
      }catch{}
      [...(program.galerie_photos||[]),...(program.images||[])].forEach(p=>{
        const s=pb.files.getUrl(program,p);
        if(!photos.some(x=>x.src===s)) photos.push({src:s,caption:str(program.titre),cat:'vue_generale'});
      });
      Object.entries(pageContent).forEach(([key,rec])=>{
        if(!key.startsWith('gallery_')||!rec.image_url) return;
        const c=key.replace('gallery_','').replace(/_\d+$/,'');
        const valid=['vue_generale','villas','parcelles','chantier','environnement','equipements'];
        const cat=valid.includes(c)?c:'vue_generale';
        if(!photos.some(x=>x.src===rec.image_url)) photos.push({src:rec.image_url,caption:str(rec.title)||cat,cat});
      });
      // Aucun fallback Unsplash — la galerie reste vide si aucune photo n'est configurée en CMS
      if(ok) setAllPhotos(photos);
    })();
    return ()=>{ok=false;};
  },[program,pageContent]);

  useEffect(()=>{
    if(!program) return;
    let ok=true;
    setUpdatesLoading(true);
    pb.collection('program_updates').getList(updatesPage,5,{filter:`program="${program.id}"`,sort:'-created',$autoCancel:false})
      .then(r=>{ if(!ok) return; setUpdates(p=>updatesPage===1?r.items:[...p,...r.items]); setUpdatesMore(r.page<r.totalPages); })
      .catch(()=>{}).finally(()=>{ if(ok) setUpdatesLoading(false); });
    return ()=>{ok=false;};
  },[program,updatesPage]);

  useEffect(()=>{
    if(!program) return;
    let ok=true;
    setLoadingBiens(true);
    const f=[`programId="${program.id}"`];
    if(biensFilter) f.push(`statut="${biensFilter}"`);
    if(biensSearch) f.push(`numero_lot~"${biensSearch}"`);
    if(biensType)   f.push(`typologie="${biensType}"`);
    pb.collection('biens').getList(biensPage,PER,{filter:f.join(' && '),sort:'numero_lot',$autoCancel:false})
      .then(r=>{ if(ok){ setBiens(r.items); setBiensTotal(r.totalItems); } })
      .catch(()=>{}).finally(()=>{ if(ok) setLoadingBiens(false); });
    return ()=>{ok=false;};
  },[program,biensPage,biensFilter,biensSearch,biensType]);

  useEffect(()=>{
    if(!program) return;
    (async()=>{
      const s={};
      for(const k of['disponible','reserve','vendu']){
        try{ const r=await pb.collection('biens').getList(1,1,{filter:`programId="${program.id}" && statut="${k}"`,$autoCancel:false}); s[k]=r.totalItems; }catch{}
      }
      setBiensStats(s);
    })();
  },[program]);

  useEffect(()=>{ const p=Number(program?.price||program?.prix||0); if(p) setSimPrix(p); },[program]);

  useEffect(()=>{
    if(!program) return;
    let ok=true;
    setLoadingIlots(true);
    pb.collection('biens').getFullList({
      filter:`programId="${program.id}" && ilot != ""`,
      sort:'ilot,numero_lot',
      $autoCancel:false,
    }).then(r=>{ if(ok) setAllBiens(r); }).catch(()=>{}).finally(()=>{ if(ok) setLoadingIlots(false); });
    return ()=>{ok=false;};
  },[program]);

  const fphotos = useMemo(()=>galleryCat==='tous'?allPhotos:allPhotos.filter(p=>p.cat===galleryCat),[allPhotos,galleryCat]);

  const ilotGroups = useMemo(()=>{
    const groups = {};
    allBiens.forEach(b=>{
      const k = str(b.ilot);
      if(!k) return;
      if(!groups[k]) groups[k] = { num:k, total:0, dispo:0, reserve:0, surface_min:Infinity, surface_max:0, prix_min:Infinity };
      const g = groups[k];
      g.total++;
      if(b.statut==='disponible') g.dispo++;
      if(b.statut==='reserve') g.reserve++;
      const s = Number(b.surface)||0;
      if(s>0){ g.surface_min=Math.min(g.surface_min,s); g.surface_max=Math.max(g.surface_max,s); }
      const p = Number(b.prix)||0;
      if(p>0) g.prix_min=Math.min(g.prix_min,p);
    });
    // Sort by ilot number
    return Object.values(groups)
      .map(g=>({...g, surface_min:g.surface_min===Infinity?225:g.surface_min, prix_min:g.prix_min===Infinity?0:g.prix_min}))
      .sort((a,b)=>Number(a.num)-Number(b.num));
  },[allBiens]);

  const ilotBiens = useMemo(()=>{
    if(!selectedIlot) return [];
    return allBiens.filter(b=>str(b.ilot)===selectedIlot);
  },[allBiens,selectedIlot]);

  const ILOTS_PER_PAGE = 10;
  const totalIlotPages = Math.ceil(ilotGroups.length / ILOTS_PER_PAGE);
  const pagedIlots = useMemo(()=>
    ilotGroups.slice(ilotPage * ILOTS_PER_PAGE, (ilotPage + 1) * ILOTS_PER_PAGE),
  [ilotGroups, ilotPage]);

  useEffect(()=>{
    if(!lightboxOpen) return;
    const h=e=>{ if(e.key==='ArrowRight') setLightboxIndex(p=>Math.min(p+1,fphotos.length-1)); if(e.key==='ArrowLeft') setLightboxIndex(p=>Math.max(p-1,0)); if(e.key==='Escape') setLightboxOpen(false); };
    window.addEventListener('keydown',h);
    return ()=>window.removeEventListener('keydown',h);
  },[lightboxOpen,fphotos.length]);

  /* ── content helpers ── */
  const pc  = (k,fb='') => str(pageContent[k]?.description)||fb;
  const pct = (k,fb='') => str(pageContent[k]?.title)||fb;
  const pci = (k,fb='') => str(pageContent[k]?.image_url)||fb;
  /* ── prix réel : price (ancien champ) ou prix (nouveau champ) ── */
  const prixDepart = Number(program?.price||program?.prix||0) || 3500000;

  const parseDistances = raw => {
    if(!raw) return null;
    const ls=raw.split('\n').filter(l=>l.includes('|'));
    return ls.length ? ls.map(l=>{ const [a,b]=(l||'').split('|'); return {label:str(a).trim(),dist:str(b).trim()}; }) : null;
  };

  const parseTemoignage = rec => {
    if(!rec) return null;
    const parts=(str(rec.title)||'').split(/[—-]/).map(s=>s.trim());
    const nom=parts[0]||''; const role=parts[1]||'';
    const lines=(str(rec.description)||'').split('\n');
    const note=parseInt(lines.find(l=>l.startsWith('Note:'))?.replace('Note:','').trim())||5;
    const type=lines.find(l=>l.startsWith('Type:'))?.replace('Type:','').trim()||'';
    const date=lines.find(l=>l.startsWith('Date:'))?.replace('Date:','').trim()||'';
    const ville=lines.find(l=>l.startsWith('Ville:'))?.replace('Ville:','').trim()||'';
    const text=lines.filter(l=>!l.match(/^(Note|Type|Date|Ville):/)).join(' ').trim();
    return {nom,role,note,type,date,ville,text,image_url:str(rec.image_url)};
  };

  /* ── loading/error ── */
  if(loading) return (
    <div className="min-h-screen flex flex-col"><Header/>
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-14 h-14 rounded-full border-4 border-[#1400FF] border-t-transparent animate-spin mx-auto"/>
          <p className="text-gray-500 font-medium">Chargement du programme…</p>
        </div>
      </div>
      <Footer/>
    </div>
  );
  if(error||!program) return (
    <div className="min-h-screen flex flex-col"><Header/>
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <AlertCircle size={56} className="text-red-400 mx-auto mb-5"/>
          <h2 className="text-2xl font-bold mb-3">Programme introuvable</h2>
          <p className="text-gray-500 mb-8">{error}</p>
          <Button onClick={()=>navigate('/programmes')}><ArrowLeft size={16} className="mr-2"/>Retour</Button>
        </div>
      </div>
      <Footer/>
    </div>
  );

  /* ── derived ── */
  const coverUrl = program.image_couverture
    ? pb.files.getUrl(program,program.image_couverture)
    : program.image ? pb.files.getUrl(program,program.image)
    : '';

  const statusColor = {'En commercialisation':'bg-emerald-500','Bientôt disponible':'bg-amber-500','Complet':'bg-slate-600'}[str(program.status)]||'bg-emerald-500';

  const amenities = (()=>{
    const dyn=pc('equipements','');
    if(dyn) return dyn.split('\n').filter(Boolean).map((l,i)=>({ label:l.trim(), Icon:[Shield,Droplets,Zap,TreePine,Building2,Users,CheckCircle2,Award,Star,MapPin,Home,Phone,Calendar,TrendingUp][i%14], cols:[{bg:'bg-blue-50',ic:'text-blue-600'},{bg:'bg-cyan-50',ic:'text-cyan-600'},{bg:'bg-yellow-50',ic:'text-yellow-600'},{bg:'bg-emerald-50',ic:'text-emerald-600'},{bg:'bg-slate-50',ic:'text-slate-600'},{bg:'bg-purple-50',ic:'text-purple-600'},{bg:'bg-red-50',ic:'text-red-600'},{bg:'bg-orange-50',ic:'text-orange-600'}][i%8] }));
    const raw=parseJSON(program.amenities);
    return (raw||[
      'Sécurité 24h/24','Eau courante (SDE)','Électricité SENELEC','Espaces verts','Voiries bitumées',
      'Gardiennage résidentiel','Titre foncier individuel','Financement bancaire','Écoles & mosquées','Marché de quartier',
    ]).map((item,i)=>({
      label: typeof item==='string'?item:str(item.label||item.name||''),
      Icon:[Shield,Droplets,Zap,TreePine,Building2,Users,CheckCircle2,Award,Star,MapPin,Home,Phone,Calendar,TrendingUp][i%14],
      cols:[{bg:'bg-blue-50',ic:'text-blue-600'},{bg:'bg-cyan-50',ic:'text-cyan-600'},{bg:'bg-yellow-50',ic:'text-yellow-600'},{bg:'bg-emerald-50',ic:'text-emerald-600'},{bg:'bg-slate-50',ic:'text-slate-600'},{bg:'bg-purple-50',ic:'text-purple-600'},{bg:'bg-red-50',ic:'text-red-600'},{bg:'bg-orange-50',ic:'text-orange-600'}][i%8],
    }));
  })();

  // Avantages dynamiques — lit program.features (objets {titre,desc,actif} ou chaînes)
  const avantagesList = (()=>{
    const raw=parseJSON(program.features);
    if(!raw||!raw.length) return [];
    return raw
      .map(item=> typeof item==='string'
        ? {titre:item, desc:'', actif:true}
        : {titre:str(item.titre||item.label||item.name||''), desc:str(item.desc||item.description||''), actif:item.actif!==false}
      )
      .filter(a=>a.actif && a.titre);
  })();
  const featuresList = avantagesList.map(a=>a.titre);

  // Icônes cycliques pour les cartes avantages
  const AVANTAGE_ICONS = [
    {Icon:CheckCircle2, color:'from-emerald-500 to-teal-600', bg:'bg-emerald-50', ic:'text-emerald-600'},
    {Icon:TrendingUp,   color:'from-blue-500 to-indigo-600',  bg:'bg-blue-50',    ic:'text-blue-600'},
    {Icon:Landmark,     color:'from-purple-500 to-violet-600',bg:'bg-purple-50',  ic:'text-purple-600'},
    {Icon:Navigation,   color:'from-amber-500 to-orange-600', bg:'bg-amber-50',   ic:'text-amber-600'},
    {Icon:Zap,          color:'from-yellow-500 to-amber-600', bg:'bg-yellow-50',  ic:'text-yellow-600'},
    {Icon:Users,        color:'from-rose-500 to-pink-600',    bg:'bg-rose-50',    ic:'text-rose-600'},
    {Icon:Shield,       color:'from-cyan-500 to-sky-600',     bg:'bg-cyan-50',    ic:'text-cyan-600'},
    {Icon:Award,        color:'from-orange-500 to-red-600',   bg:'bg-orange-50',  ic:'text-orange-600'},
  ];

  // Vidéos — lit program.video_1 et program.video_2 directement
  const videos = [program.video_1, program.video_2]
    .filter(Boolean)
    .map(url => ({ embedUrl: parseVideoUrl(url), raw: url }))
    .filter(v => v.embedUrl);

  const totalPages = Math.ceil(biensTotal/PER);
  const avPct      = parseInt(pct('avancement','').match(/(\d+)/)?.[1]||'0')||0;
  const avEtape    = pct('avancement','Travaux en cours').replace(/^\d+%\s*[—\-]?\s*/,'').trim()||'Travaux en cours';
  const avLiv      = pc('avancement','').match(/Livraison\s*:\s*(.+)/)?.[1]?.trim()||'';
  const distances  = parseDistances(pc('localisation',''));
  const temoignages= [1,2,3].map(n=>parseTemoignage(pageContent[`temoignage_${n}`])).filter(Boolean);
  const documents  = [1,2,3,4].map(n=>pageContent[`document_${n}`]).filter(Boolean);
  const planImg    = pci('plan_masse','');
  const whatsappUrl = `https://wa.me/${pc('whatsapp','221776649400').replace(/\D/g,'')}`;

  const NAVLINKS = [
    {id:'galerie',     label:'Galerie'},
    {id:'lots-section',label:'Disponibilités'},
    {id:'avancement',  label:'Avancement'},
    {id:'financement', label:'Financement'},
    {id:'localisation',label:'Localisation'},
  ];

  /* ════════════════════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════════════════════ */
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FC] overflow-x-hidden">
      <Helmet>
        <title>{str(program.titre)} — Programme immobilier Sénégal | CPI Immobilier</title>
        <meta name="description" content={str(program.description_courte)||`Programme immobilier ${str(program.titre)} pour enseignants du Sénégal — CPI Immobilier. Financement bancaire, titre foncier individuel.`}/>
        <link rel="canonical" href={`https://cpi-chues.com/programmes/${slugifyProgram(program.titre || program.title)}`}/>
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content={`${str(program.titre)}, programme immobilier Sénégal, ${str(program.localisation) || 'Thiès'} enseignant, CPI CHUES programme, financement bancaire ${str(program.titre)}, logement enseignant Sénégal, titre foncier programme CPI, villa enseignant Sénégal, parcelle viabilisée enseignant, promoteur immobilier enseignant Sénégal`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content={`${str(program.titre)} — CPI Immobilier`}/>
        <meta property="og:description" content={str(program.description_courte)||`Programme ${str(program.titre)} pour enseignants et fonctionnaires du Sénégal. Financement bancaire disponible.`}/>
        <meta property="og:url" content={`https://cpi-chues.com/programmes/${slugifyProgram(program.titre || program.title)}`}/>
        <meta property="og:image" content={coverUrl || 'https://cpi-chues.com/logos/cpi-logo.png'}/>
        <meta property="og:image:alt" content={`${str(program.titre)} — Programme immobilier CPI CHUES Sénégal`}/>
        <meta name="twitter:card" content="summary_large_image"/>
        <meta name="twitter:title" content={`${str(program.titre)} — CPI Immobilier`}/>
        <meta name="twitter:description" content={str(program.description_courte)||`Programme ${str(program.titre)} pour enseignants du Sénégal. Financement bancaire.`}/>
        <meta name="twitter:image" content={coverUrl || 'https://cpi-chues.com/logos/cpi-logo.png'}/>
        <link rel="preload" as="image" href={coverUrl}/>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Programmes', item: 'https://cpi-chues.com/programmes' },
            { '@type': 'ListItem', position: 3, name: str(program.titre) },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'RealEstateListing',
          name: str(program.titre),
          description: str(program.description) || `Programme immobilier CPI CHUES — ${str(program.titre)} à Ngolfagnick, Thiès, Sénégal.`,
          url: `https://cpi-chues.com/programmes/${slugifyProgram(program.titre || program.title)}`,
          image: coverUrl || 'https://cpi-chues.com/logos/cpi-logo.png',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Ngolfagnick',
            addressLocality: 'Thiès',
            addressCountry: 'SN',
          },
          seller: { '@type': 'Organization', name: 'CPI — Compagnie Prestige Immobilier', url: 'https://cpi-chues.com' },
          audience: { '@type': 'Audience', audienceType: "Enseignants membres CHUES du Sénégal" },
        })}</script>
      </Helmet>
      <Header/>

      <main id="main-content" tabIndex={-1} className="flex-1">

        {/* ════════════════════════════════════════
            HERO — SPECTACULAR
        ════════════════════════════════════════ */}
        <section ref={heroRef} className="relative h-screen min-h-[700px] max-h-[960px] flex items-end overflow-hidden">
          <motion.div style={{y:heroY}} className="absolute inset-0 scale-[1.1]">
            {coverUrl ? (
              <img src={coverUrl} alt={str(program.titre)} className="w-full h-full object-cover" fetchpriority="high"
                onError={e => { e.currentTarget.style.display = 'none'; }} />
            ) : (
              <div className="w-full h-full" style={{ background: 'linear-gradient(135deg, #150E3D 0%, #1400FF 100%)' }} />
            )}
            {/* Multi-layer overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#150E3D] via-[#150E3D]/60 to-transparent"/>
            <div className="absolute inset-0 bg-gradient-to-r from-[#150E3D]/50 via-transparent to-transparent"/>
          </motion.div>

          {/* Status badge */}
          <motion.div initial={{opacity:0,y:-20}} animate={{opacity:1,y:0}} transition={{delay:0.5}}
            className="absolute top-24 right-5 md:right-10 z-20">
            <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold text-white shadow-2xl ${statusColor}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-pulse"/>
              {str(program.status)||'En commercialisation'}
            </span>
          </motion.div>

          <motion.div style={{opacity:heroOpacity}} className="relative z-10 w-full pb-16 md:pb-20">
            <div className="max-w-7xl mx-auto px-5 md:px-10">
              <motion.div initial="hidden" animate="visible" variants={stagger} className="max-w-4xl">

                {/* Breadcrumb */}
                <motion.div variants={fadeUp} className="flex items-center gap-2 text-white/70 text-xs mb-6">
                  <Link to="/" className="hover:text-white/80 transition-colors">Accueil</Link>
                  <ChevronRight size={11}/>
                  <Link to="/programmes" className="hover:text-white/80 transition-colors">Programmes</Link>
                  <ChevronRight size={11}/>
                  <span className="text-white/70">{str(program.titre)}</span>
                </motion.div>

                {/* Location */}
                <motion.div variants={fadeUp}>
                  <span className="inline-flex items-center gap-1.5 bg-[#1400FF]/80 backdrop-blur-sm text-white text-xs font-bold px-3 py-1.5 rounded-full mb-4 uppercase tracking-widest">
                    <MapPin size={11}/> {str(program.region)||'Région de Thiès, Sénégal'}
                  </span>
                </motion.div>

                {/* Title */}
                <motion.h1 variants={fadeUp}
                  className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black text-white leading-[0.95] mb-4 tracking-tight">
                  {str(program.titre)}
                </motion.h1>

                {/* Marketing phrase */}
                <motion.p variants={fadeUp} className="text-base md:text-xl text-white/70 mb-2 max-w-2xl leading-relaxed">
                  {str(program.description_courte)||'Investissez dans un programme résidentiel moderne à Thiès, pensé pour les enseignants et fonctionnaires du Sénégal.'}
                </motion.p>
                <motion.p variants={fadeUp} className="text-sm text-[#D38918] font-semibold mb-8 flex items-center gap-2">
                  <MapPin size={13}/> {str(program.localisation)||'Notto Diobass & Tassette, Thiès'}
                </motion.p>

                {/* CTA row — 2 boutons max */}
                <motion.div variants={fadeUp} className="flex flex-wrap gap-3">
                  <Link to={`/inscription?programme=${program.id}`}
                    className="inline-flex items-center gap-2 bg-[#1400FF] hover:bg-[#0C00A8] text-white px-8 py-4 rounded-2xl font-bold text-base shadow-2xl shadow-[#1400FF]/50 transition-all hover:scale-[1.02]">
                    <ShoppingCart size={18}/> {pct('hero_cta_principal','Réserver mon lot')}
                  </Link>
                  <Link to="/contact"
                    className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border-2 border-white/25 text-white px-8 py-4 rounded-2xl font-bold text-base hover:bg-white/20 transition-all">
                    <Mail size={16}/> {pct('hero_cta_secondaire','Être contacté')}
                  </Link>
                </motion.div>
              </motion.div>
            </div>
          </motion.div>

          {/* Scroll cue */}
          <motion.div initial={{opacity:0}} animate={{opacity:1}} transition={{delay:2.5}}
            className="absolute bottom-6 left-1/2 -translate-x-1/2">
            <motion.div animate={{y:[0,8,0]}} transition={{duration:1.8,repeat:Infinity}}
              className="w-6 h-9 border-2 border-white/25 rounded-full flex justify-center pt-2">
              <div className="w-1 h-2.5 bg-white/50 rounded-full"/>
            </motion.div>
          </motion.div>
        </section>

        {/* ════════════════════════════════════════
            QUICK STATS STRIP
        ════════════════════════════════════════ */}
        <div className="bg-gradient-to-r from-[#150E3D] via-[#1400FF] to-[#0C00A8]">
          <div className="max-w-7xl mx-auto px-5 md:px-10 py-4">
            <motion.div initial="hidden" animate="visible" variants={stagger}
              className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                {label:'Superficie totale',  value:`${str(program.superficie_totale)||'78'} Ha`,       Icon:Map},
                {label:'Lots disponibles',   value:biensStats.disponible!=null?Number(biensStats.disponible).toLocaleString('fr'):'—', Icon:Layers},
                {label:'Prix à partir de',   value:`${prixDepart.toLocaleString('fr-SN')} XOF`,        Icon:Award},
                {label:'Titre foncier',       value:'Individuel garanti',                               Icon:ShieldCheck},
              ].map(({label,value,Icon},i)=>(
                <motion.div key={label} variants={fadeUp}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white/8 backdrop-blur-sm border border-white/10 ${i>0?'border-l-white/5':''}`}>
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Icon size={16} className="text-[#D38918]"/>
                  </div>
                  <div>
                    <p className="text-white/45 text-[10px] font-bold uppercase tracking-wider leading-none mb-0.5">{label}</p>
                    <p className="text-white font-black text-sm leading-none">{value}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>

        {/* ════════════════════════════════════════
            STICKY NAV
        ════════════════════════════════════════ */}
        <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
          <div className="max-w-7xl mx-auto px-5 md:px-10">
            <div className="flex items-center justify-between h-12">
              <div className="flex gap-1 overflow-x-auto no-scrollbar">
                {NAVLINKS.map(({id,label})=>(
                  <button key={id} onClick={()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth'})}
                    className="whitespace-nowrap px-4 py-1.5 text-xs font-bold text-gray-500 hover:text-[#1400FF] hover:bg-[#1400FF]/5 rounded-full transition-all">
                    {label}
                  </button>
                ))}
              </div>
              <Link to={`/inscription?programme=${program.id}`}
                className="hidden sm:inline-flex items-center gap-1.5 bg-[#1400FF] text-white text-xs font-bold px-4 py-2 rounded-full hover:bg-[#0C00A8] transition-colors shrink-0">
                <ShoppingCart size={12}/> Réserver
              </Link>
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════
            AVANTAGES — 100% DYNAMIQUES (Admin)
            Visible uniquement si au moins 1 avantage actif en base
        ════════════════════════════════════════ */}
        {avantagesList.length > 0 && (
          <section className="py-16 bg-white">
            <div className="max-w-7xl mx-auto px-5 md:px-10">
              <Sec className="mb-10 text-center">
                <SecTitle
                  eyebrow={pc('avantages_badge','Nos avantages')}
                  title={pct('avantages_titre','Pourquoi choisir ce programme ?')}
                  center
                  sub={pc('avantages_sous_titre','Un investissement sécurisé dans une zone à fort potentiel de valorisation')}
                />
              </Sec>
              <motion.div initial="hidden" whileInView="visible" viewport={{once:true}} variants={stagger}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {avantagesList.map((av, i)=>{
                  const {Icon, color, bg, ic} = AVANTAGE_ICONS[i % AVANTAGE_ICONS.length];
                  return (
                    <motion.div key={i} variants={fadeUp}
                      className="relative overflow-hidden rounded-3xl p-6 bg-white border border-gray-100 hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 group cursor-default">
                      <div className={`absolute -top-12 -right-12 w-32 h-32 rounded-full bg-gradient-to-br ${color} opacity-[0.06] group-hover:opacity-[0.1] transition-opacity`}/>
                      <div className={`w-12 h-12 rounded-2xl ${bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                        <Icon size={22} className={ic}/>
                      </div>
                      <h3 className="font-bold text-[#150E3D] text-base mb-2">{av.titre}</h3>
                      {av.desc && <p className="text-gray-500 text-sm leading-relaxed">{av.desc}</p>}
                    </motion.div>
                  );
                })}
              </motion.div>
            </div>
          </section>
        )}

        {/* ════════════════════════════════════════
            À PROPOS — DEUX COLONNES
        ════════════════════════════════════════ */}
        <section className="py-16 bg-[#F5F7FC]">
          <div className="max-w-7xl mx-auto px-5 md:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">

              {/* Left: texte + stats */}
              <Sec variants={slideL}>
                <SecTitle eyebrow="À propos" title={`Le programme ${str(program.titre)}`}
                  sub="Un projet résidentiel d'exception dans la région de Thiès"/>
                <div className="mt-6 space-y-4">
                  <p className="text-gray-600 leading-[1.9] text-[15px]">{pc('description','Le Lotissement Noolfagnick et Sipani est un vaste projet immobilier porté par CPI Immobilier en partenariat avec la CHUES, couvrant deux communes : Notto Diobass et Tassette, dans la région de Thiès. Un cadre de vie exceptionnel avec toutes les commodités modernes.')}</p>
                  {/* Accent card */}
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-gradient-to-r from-[#1400FF]/5 to-[#D38918]/10 border border-[#1400FF]/10">
                    <div className="w-1 h-full min-h-[40px] rounded-full bg-gradient-to-b from-[#1400FF] to-[#D38918] shrink-0"/>
                    <p className="text-sm text-[#1400FF] font-semibold leading-relaxed italic">
                      "Un investissement sécurisé avec titre foncier individuel garanti — idéal pour les enseignants, fonctionnaires et membres de la diaspora."
                    </p>
                  </div>
                </div>

                {/* Mini stat grid */}
                <div className="mt-8 grid grid-cols-2 gap-3">
                  {[
                    {icon:Map,      label:'Superficie',   value:`${str(program.superficie_totale)||'78'} Ha`,     c:'bg-emerald-50 border-emerald-100', ic:'text-emerald-600'},
                    {icon:Layers,   label:'Lots',         value:Number(program.nombre_lots)>0?Number(program.nombre_lots).toLocaleString('fr'):'—', c:'bg-blue-50 border-blue-100', ic:'text-blue-600'},
                    {icon:Maximize, label:'Surface lot',  value:`${str(program.surface_minimum)||'225'} m²`,    c:'bg-purple-50 border-purple-100', ic:'text-purple-600'},
                    {icon:Award,    label:'Prix départ',  value:`${prixDepart.toLocaleString('fr-SN')} XOF`, c:'bg-amber-50 border-amber-100', ic:'text-amber-600'},
                    {icon:CheckCircle2, label:'Titre foncier', value:'Individuel garanti', c:'bg-primary/5 border-primary/10', ic:'text-[#1400FF]'},
                    {icon:Building2,label:'Voirie',       value:'Bitumée + réseaux',  c:'bg-slate-50 border-slate-100', ic:'text-slate-600'},
                  ].map(({icon:Icon,label,value,c,ic},i)=>(
                    <div key={i} className={`flex items-center gap-3 p-4 rounded-2xl border ${c} hover:shadow-md transition-shadow`}>
                      <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-sm">
                        <Icon size={16} className={ic}/>
                      </div>
                      <div>
                        <p className="text-[11px] text-gray-400 font-semibold">{label}</p>
                        <p className="font-black text-sm text-gray-900">{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Sec>

              {/* Right: sidebar card */}
              <Sec variants={slideR} className="space-y-5">
                <div className="bg-white rounded-3xl border border-gray-200 shadow-xl overflow-hidden">
                  <div className="bg-gradient-to-br from-[#1400FF] via-[#1400FF]/90 to-[#0C00A8] p-7 text-white">
                    <div className="flex items-center justify-between mb-5">
                      <span className="inline-flex items-center gap-1.5 bg-white/20 rounded-full text-xs font-bold px-3 py-1">
                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"/>
                        {str(program.status)||'En commercialisation'}
                      </span>
                      <Star size={18} className="text-[#D38918]" fill="#D38918"/>
                    </div>
                    <p className="text-white/55 text-[11px] font-bold uppercase tracking-wider mb-1">Prix à partir de</p>
                    <p className="text-4xl font-black mb-0.5">{prixDepart.toLocaleString('fr-SN')}</p>
                    <p className="text-white/60 text-sm">XOF / parcelle</p>
                    <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-3 gap-3 text-center">
                      {[{v:biensStats.disponible||'—',l:'Disponibles'},{v:biensStats.reserve||'—',l:'Réservés'},{v:biensStats.vendu||'—',l:'Vendus'}].map(({v,l})=>(
                        <div key={l}><p className="font-black text-xl">{typeof v==='number'?v.toLocaleString('fr'):v}</p><p className="text-white/50 text-[10px] font-semibold">{l}</p></div>
                      ))}
                    </div>
                  </div>
                  <div className="p-5 space-y-3">
                    <Link to={`/inscription?programme=${program.id}`}
                      className="flex items-center justify-center gap-2 w-full py-4 bg-[#1400FF] hover:bg-[#0C00A8] text-white rounded-xl font-bold transition-colors shadow-lg shadow-[#1400FF]/20">
                      <ShoppingCart size={16}/> Réserver mon lot
                    </Link>
                    <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors text-sm font-semibold">
                      <Phone size={14} className="text-[#25D366]"/> WhatsApp conseiller
                    </a>
                    <Link to="/contact"
                      className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-[#1400FF]/20 text-[#1400FF] hover:bg-[#1400FF]/5 transition-colors text-sm font-semibold">
                      <Mail size={14}/> Demander une brochure
                    </Link>
                  </div>
                </div>

                {/* Trust */}
                <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
                  {[
                    {Icon:Shield,       label:'Paiement sécurisé',     sub:'Partenaire bancaire'},
                    {Icon:CheckCircle2, label:'Titre foncier garanti',  sub:'Propriété légale assurée'},
                    {Icon:Award,        label:"+10 ans d'expérience",   sub:'CPI Immobilier'},
                    {Icon:Users,        label:'Accompagnement CHUES',   sub:'Enseignants & fonctionnaires'},
                  ].map(({Icon,label,sub})=>(
                    <div key={label} className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#1400FF]/8 flex items-center justify-center shrink-0">
                        <Icon size={15} className="text-[#1400FF]"/>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-800">{label}</p>
                        <p className="text-[11px] text-gray-400">{sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Sec>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════
            GALERIE PREMIUM
        ════════════════════════════════════════ */}
        <section id="galerie" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-5 md:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
              <Sec><SecTitle eyebrow="Galerie photos" title="Découvrez le programme en images" sub={`${allPhotos.length} visuels disponibles`}/></Sec>
              <button onClick={()=>{setLightboxIndex(0);setLightboxOpen(true);}}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#1400FF] hover:underline shrink-0">
                <Eye size={15}/> Voir tout ({allPhotos.length})
              </button>
            </div>

            {/* Category tabs */}
            <div className="flex gap-2 flex-wrap mb-6">
              {GCATS.filter(c=>c.key==='tous'||allPhotos.some(p=>p.cat===c.key)).map(({key,label,Icon})=>(
                <button key={key} onClick={()=>setGalleryCat(key)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    galleryCat===key ? 'bg-[#1400FF] text-white border-[#1400FF] shadow-md' : 'border-gray-200 text-gray-500 hover:border-[#1400FF]/40 hover:text-[#1400FF] bg-white'}`}>
                  <Icon size={11}/> {label}
                  <span className={`${galleryCat===key?'text-white/60':'text-gray-300'}`}>·{key==='tous'?allPhotos.length:allPhotos.filter(p=>p.cat===key).length}</span>
                </button>
              ))}
            </div>

            {/* Asymmetric grid */}
            <AnimatePresence mode="wait">
              <motion.div key={galleryCat} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
                className="grid grid-cols-4 grid-rows-2 gap-2 rounded-3xl overflow-hidden h-[260px] sm:h-[420px]">
                {/* Large left */}
                {fphotos[0] && (
                  <motion.div initial={{opacity:0,scale:1.05}} animate={{opacity:1,scale:1}} transition={{duration:0.5}}
                    className="col-span-2 row-span-2 relative cursor-pointer group overflow-hidden bg-gray-200"
                    onClick={()=>{setLightboxIndex(0);setLightboxOpen(true);}}>
                    <img src={fphotos[0].src} alt={fphotos[0].caption} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"/>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"/>
                    <div className="absolute bottom-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white font-bold text-sm bg-black/40 backdrop-blur-sm px-3 py-1.5 rounded-full">{fphotos[0].caption}</span>
                    </div>
                    <div className="absolute top-3 left-3">
                      <span className="bg-black/40 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded-full capitalize">
                        {GCATS.find(c=>c.key===fphotos[0].cat)?.label}
                      </span>
                    </div>
                  </motion.div>
                )}
                {/* Right 4 */}
                {fphotos.slice(1,5).map((photo,idx)=>{
                  const isLast = idx===3 && fphotos.length>5;
                  return (
                    <motion.div key={idx} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:idx*0.07}}
                      className="relative cursor-pointer group overflow-hidden bg-gray-200"
                      onClick={()=>{setLightboxIndex(idx+1);setLightboxOpen(true);}}>
                      <img src={photo.src} alt={photo.caption} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108"/>
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
                        <Search className="text-white opacity-0 group-hover:opacity-100 transition-all drop-shadow-xl" size={22}/>
                      </div>
                      {isLast && (
                        <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center">
                          <span className="text-white font-black text-3xl">+{fphotos.length-5}</span>
                          <span className="text-white/70 text-xs mt-1">photos</span>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* ════════════════════════════════════════
            VIDÉOS — dynamiques depuis l'admin
            Visible uniquement si au moins 1 vidéo renseignée
        ════════════════════════════════════════ */}
        {videos.length > 0 && (
          <section className="py-16 bg-white">
            <div className="max-w-6xl mx-auto px-5 md:px-10">
              <Sec className="mb-10 text-center">
                <SecTitle eyebrow="Vidéos" title="Découvrez le programme en vidéo" center
                  sub="Visite virtuelle, présentation et avancement du chantier"/>
              </Sec>
              <motion.div initial="hidden" whileInView="visible" viewport={{once:true}} variants={stagger}
                className={`grid gap-6 ${videos.length === 1 ? 'grid-cols-1 max-w-3xl mx-auto' : 'grid-cols-1 md:grid-cols-2'}`}>
                {videos.map((v, i) => (
                  <motion.div key={i} variants={fadeUp}>
                    <div className="relative w-full rounded-3xl overflow-hidden shadow-xl aspect-video"
                      style={{border:'1px solid #E2E6F0'}}>
                      <iframe
                        src={v.embedUrl}
                        title={`Vidéo ${i + 1} — ${str(program.titre)}`}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </section>
        )}

        {/* ════════════════════════════════════════
            LOCALISATION
        ════════════════════════════════════════ */}
        <section id="localisation" className="py-16 bg-[#F5F7FC]">
          <div className="max-w-7xl mx-auto px-5 md:px-10">
            <Sec className="mb-10 text-center">
              <SecTitle eyebrow="Localisation" title="Un emplacement stratégique" center
                sub="Au cœur du développement de la région de Thiès, entre Dakar et l'AIBD"/>
            </Sec>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
              {/* Map */}
              <Sec variants={slideL} className="lg:col-span-3">
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden h-full">
                  <div className="h-72 md:h-96 bg-gray-100">
                    <iframe title="Localisation" className="w-full h-full border-0" loading="lazy"
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(str(program.localisation)||'Notto Diobass, Thiès, Sénégal')}&z=11&output=embed`}/>
                  </div>
                  <div className="p-5 border-t border-gray-100">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#1400FF]/10 flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin size={16} className="text-[#1400FF]"/>
                      </div>
                      <div>
                        <p className="font-bold text-gray-900 text-sm">Adresse officielle</p>
                        <p className="text-gray-500 text-sm mt-0.5">{str(program.localisation)||'Commune de Notto Diobass & Tassette, Région de Thiès, Sénégal'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </Sec>

              {/* Access times + POI */}
              <div className="lg:col-span-2 space-y-4">
                <Sec variants={slideR}>
                  <h3 className="font-bold text-gray-900 text-base mb-3 flex items-center gap-2">
                    <Car size={16} className="text-[#1400FF]"/> Temps d'accès
                  </h3>
                  <div className="space-y-2">
                    {(distances||[
                      {label:'Thiès-ville',    dist:'25 km · 30 min'},
                      {label:'Aéroport AIBD',  dist:'45 km · 45 min'},
                      {label:'Dakar centre',   dist:'75 km · 1h30'},
                      {label:'Autoroute A1',   dist:'15 km · 20 min'},
                      {label:'Mbour',          dist:'60 km · 1h'},
                      {label:'Navette CPI',    dist:'Chaque samedi'},
                    ]).map((d,i)=>{
                      const cols=['bg-blue-50 border-blue-100 text-blue-700','bg-indigo-50 border-indigo-100 text-indigo-700','bg-purple-50 border-purple-100 text-purple-700','bg-emerald-50 border-emerald-100 text-emerald-700','bg-amber-50 border-amber-100 text-amber-700','bg-[#1400FF]/5 border-[#1400FF]/15 text-[#1400FF]'];
                      const dots=['bg-blue-500','bg-indigo-500','bg-purple-500','bg-emerald-500','bg-amber-500','bg-[#1400FF]'];
                      return (
                        <div key={i} className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${cols[i%6]} hover:shadow-sm transition-shadow`}>
                          <span className="flex items-center gap-2 font-bold text-sm">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${dots[i%6]}`}/>
                            {d.label}
                          </span>
                          <span className="text-xs font-semibold text-gray-500">{d.dist}</span>
                        </div>
                      );
                    })}
                  </div>
                </Sec>

                <Sec variants={slideR} delay={0.1}>
                  <h3 className="font-bold text-gray-900 text-base mb-3 flex items-center gap-2">
                    <Building2 size={16} className="text-[#1400FF]"/> Points d'intérêt proches
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      {Icon:GraduationCap, label:'Écoles',     c:'text-blue-600 bg-blue-50'},
                      {Icon:Church,        label:'Mosquées',   c:'text-emerald-600 bg-emerald-50'},
                      {Icon:Store,         label:'Marché',     c:'text-amber-600 bg-amber-50'},
                      {Icon:Hospital,      label:'Hôpital',    c:'text-red-600 bg-red-50'},
                      {Icon:Plane,         label:'AIBD',       c:'text-indigo-600 bg-indigo-50'},
                      {Icon:Car,           label:'Autoroute',  c:'text-purple-600 bg-purple-50'},
                    ].map(({Icon,label,c})=>(
                      <div key={label} className="flex items-center gap-2 p-2.5 bg-white rounded-xl border border-gray-100 hover:shadow-sm transition-shadow">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${c.split(' ')[1]}`}>
                          <Icon size={14} className={c.split(' ')[0]}/>
                        </div>
                        <span className="text-xs font-semibold text-gray-700">{label}</span>
                      </div>
                    ))}
                  </div>
                </Sec>

                {/* Strategic note */}
                <Sec variants={slideR} delay={0.15}>
                  <div className="bg-gradient-to-br from-[#1400FF] to-[#0C00A8] rounded-2xl p-5 text-white">
                    <TrendingUp size={20} className="text-[#D38918] mb-2"/>
                    <p className="font-bold text-sm mb-1">Emplacement stratégique</p>
                    <p className="text-white/65 text-xs leading-relaxed">Situé sur la RN2, zone en plein développement. Fort potentiel de valorisation à court et moyen terme.</p>
                  </div>
                </Sec>
              </div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════
            DISPONIBILITÉS — par îlot
        ════════════════════════════════════════ */}
        <section id="lots-section" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-5 md:px-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-6">
              <Sec>
                <SecTitle eyebrow="Disponibilités" title="Catalogue des lots"
                  sub={selectedIlot ? `Îlot ${selectedIlot} — ${ilotBiens.length} lot${ilotBiens.length>1?'s':''}` : `${ilotGroups.length} îlot${ilotGroups.length>1?'s':''} · ${allBiens.length} lots au total`}/>
              </Sec>
              <div className="flex flex-wrap gap-2 items-center">
                {/* Mode toggle */}
                <div className="flex border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
                  <button onClick={()=>{setBiensIlotMode(true);setSelectedIlot(null);}}
                    className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all ${biensIlotMode?'bg-[#1400FF] text-white':'text-gray-500 hover:bg-gray-50'}`}>
                    <Layers size={12}/> Par îlot
                  </button>
                  <button onClick={()=>setBiensIlotMode(false)}
                    className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all ${!biensIlotMode?'bg-[#1400FF] text-white':'text-gray-500 hover:bg-gray-50'}`}>
                    <Grid3X3 size={12}/> Par lot
                  </button>
                </div>
              </div>
            </div>

            {/* Barre de stats disponibilités */}
            {Object.keys(biensStats).length>0 && !selectedIlot && (
              <div className="mb-6 grid grid-cols-3 gap-3">
                {[
                  {key:'disponible', Icon:CheckCircle2, label:'Lots disponibles', color:'bg-emerald-50 border-emerald-200', ic:'text-emerald-600', val:'bg-emerald-500'},
                  {key:'reserve',    Icon:Clock,        label:'Lots réservés',    color:'bg-amber-50 border-amber-200',   ic:'text-amber-600',   val:'bg-amber-400'},
                  {key:'vendu',      Icon:Award,        label:'Lots vendus',      color:'bg-gray-50 border-gray-200',     ic:'text-gray-500',    val:'bg-gray-400'},
                ].map(({key,Icon,label,color,ic,val})=>{
                  const count = biensStats[key]||0;
                  const total = (Number(biensStats.disponible)||0)+(Number(biensStats.reserve)||0)+(Number(biensStats.vendu)||0);
                  const pct2  = total>0?Math.round((Number(count)/total)*100):0;
                  return (
                    <div key={key} className={`flex items-center gap-3 p-4 rounded-2xl border ${color}`}>
                      <div className={`w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-sm`}>
                        <Icon size={18} className={ic}/>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider truncate">{label}</p>
                        <div className="flex items-baseline gap-1">
                          <p className="text-xl font-black text-gray-900">{Number(count).toLocaleString('fr')}</p>
                          <p className="text-xs text-gray-400 font-medium">/ {total} ({pct2}%)</p>
                        </div>
                        <div className="mt-1 h-1 bg-white rounded-full overflow-hidden">
                          <div className={`h-full ${val} rounded-full`} style={{width:`${pct2}%`}}/>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── MODE ÎLOT ── */}
            {biensIlotMode && !selectedIlot && (
              <>
                {loadingIlots ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {Array.from({length:10}).map((_,i)=>(
                      <div key={i} className="bg-gray-100 animate-pulse rounded-2xl h-40"/>
                    ))}
                  </div>
                ) : ilotGroups.length===0 ? (
                  <div className="text-center py-20 bg-gray-50 rounded-3xl">
                    <Layers size={44} className="mx-auto mb-4 text-gray-200"/>
                    <p className="text-gray-500 font-semibold">Aucun îlot disponible</p>
                  </div>
                ) : (
                  <>
                    <motion.div initial="hidden" animate="visible" variants={stagger}
                      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                      {pagedIlots.map(ilot=>{
                        const pct_dispo = ilot.total>0 ? Math.round((ilot.dispo/ilot.total)*100) : 0;
                        const allSold = ilot.dispo===0;
                        return (
                          <motion.button key={ilot.num} variants={fadeUp}
                            onClick={()=>{ if(!allSold){ setSelectedIlot(ilot.num); setBiensIlotMode(true); }}}
                            disabled={allSold}
                            className={`relative bg-white rounded-2xl border text-left flex flex-col overflow-hidden transition-all duration-300 group ${allSold?'opacity-50 cursor-not-allowed':'cursor-pointer hover:shadow-2xl hover:-translate-y-1.5 hover:border-[#1400FF]/40'}`}
                            style={{borderColor: allSold?'#e5e7eb':'#E2E6F0'}}>
                            {/* Header coloré */}
                            <div className={`px-4 pt-4 pb-3 ${allSold?'bg-gray-50':'bg-gradient-to-br from-[#1400FF]/5 to-[#D38918]/10'}`}>
                              <div className="flex items-center justify-between mb-3">
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-base text-white shadow-lg ${allSold?'bg-gray-400':'bg-gradient-to-br from-[#1400FF] to-[#0C00A8] shadow-[#1400FF]/30 group-hover:scale-105 transition-transform'}`}>
                                  {ilot.num}
                                </div>
                                {ilot.dispo>0 ? (
                                  <div className="text-right">
                                    <span className="block text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                                      {ilot.dispo}/{ilot.total} dispo
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-gray-100 text-gray-500 border border-gray-200">
                                    Complet
                                  </span>
                                )}
                              </div>
                              <p className="font-black text-gray-900 text-sm">Îlot {ilot.num}</p>
                              <p className="text-[11px] text-gray-400 mt-0.5">{ilot.total} lot{ilot.total>1?'s':''} · {ilot.surface_min===ilot.surface_max?`${ilot.surface_min} m²`:`${ilot.surface_min}–${ilot.surface_max} m²`}</p>
                            </div>
                            {/* Footer */}
                            <div className="px-4 pb-4 pt-3 border-t border-gray-50 flex flex-col gap-2.5">
                              {ilot.prix_min>0 && (
                                <div>
                                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">À partir de</p>
                                  <p className="text-xs font-black text-[#1400FF]">{ilot.prix_min.toLocaleString('fr-SN')} <span className="font-normal text-gray-400">XOF</span></p>
                                </div>
                              )}
                              {/* Barre de dispo */}
                              <div>
                                <div className="flex justify-between text-[9px] text-gray-400 font-semibold mb-1">
                                  <span>{pct_dispo}% disponible</span>
                                  <span>{ilot.reserve} réservé{ilot.reserve>1?'s':''}</span>
                                </div>
                                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                                  <motion.div initial={{width:0}} whileInView={{width:`${pct_dispo}%`}} viewport={{once:true}} transition={{duration:0.8,delay:0.1}}
                                    className={`h-full rounded-full ${pct_dispo>60?'bg-emerald-400':pct_dispo>30?'bg-amber-400':'bg-red-400'}`}/>
                                </div>
                              </div>
                              {!allSold && (
                                <div className="flex items-center justify-end gap-1 text-[10px] font-bold text-[#1400FF] opacity-0 group-hover:opacity-100 transition-opacity">
                                  Voir les lots <ChevronRight size={11}/>
                                </div>
                              )}
                            </div>
                          </motion.button>
                        );
                      })}
                    </motion.div>

                    {/* ── Pagination îlots ── */}
                    <PaginationSimple
                      currentPage={ilotPage + 1}
                      totalPages={totalIlotPages}
                      onPrev={()=>{ setIlotPage(p=>Math.max(0,p-1)); window.scrollTo({top: document.getElementById('lots-section')?.offsetTop - 80 || 0, behavior:'smooth'}); }}
                      onNext={()=>{ setIlotPage(p=>Math.min(totalIlotPages-1,p+1)); window.scrollTo({top: document.getElementById('lots-section')?.offsetTop - 80 || 0, behavior:'smooth'}); }}
                    />
                  </>
                )}
              </>
            )}

            {/* ── MODE ÎLOT — lots d'un îlot sélectionné ── */}
            {biensIlotMode && selectedIlot && (
              <>
                {/* Back button */}
                <button onClick={()=>{ setSelectedIlot(null); setIlotPage(0); }}
                  className="flex items-center gap-2 text-sm font-bold text-[#1400FF] hover:underline mb-6">
                  <ChevronLeft size={16}/> Retour aux îlots
                </button>
                <motion.div initial="hidden" animate="visible" variants={stagger}
                  className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {ilotBiens.map(bien=>{
                    const s=str(bien.statut)||'disponible';
                    const cfg=STATUT[s]||STATUT.disponible;
                    const isAvail=s==='disponible';
                    const prix=Number(bien.prix)||prixDepart;
                    const btnLabel=str(bien.bouton_texte)||'Réserver ce lot';
                    return (
                      <motion.div key={bien.id} variants={fadeUp}
                        className={`relative bg-white rounded-2xl overflow-hidden border flex flex-col transition-all duration-300 group ${isAvail?'border-gray-100 hover:border-[#1400FF]/30 hover:shadow-xl hover:-translate-y-1':'border-gray-100 opacity-65'}`}>
                        {/* Bande colorée statut en haut */}
                        <div className={`h-1 w-full ${cfg.bg}`}/>
                        <div className="p-4 flex flex-col flex-1 gap-2">
                          {/* Header : numéro + statut */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${isAvail?'bg-[#1400FF]':'bg-gray-300'}`}>
                                <Building2 size={11} className="text-white"/>
                              </div>
                              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                                Lot {str(bien.numero_lot)}
                              </span>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.light} ${cfg.text}`}>{cfg.label}</span>
                          </div>
                          {/* Surface — élément principal */}
                          <div className="flex items-baseline gap-1 mt-1">
                            <span className="text-3xl font-black text-gray-900 leading-none">{str(bien.surface)||'225'}</span>
                            <span className="text-sm font-semibold text-gray-400">m²</span>
                          </div>
                          {/* Caractéristiques */}
                          {(bien.orientation || bien.notes_internes) && (
                            <div className="flex flex-wrap gap-1">
                              {bien.orientation && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-gray-50 text-gray-600 border border-gray-100">
                                  {str(bien.orientation)}
                                </span>
                              )}
                              {bien.notes_internes && (
                                <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-100">
                                  {str(bien.notes_internes)}
                                </span>
                              )}
                            </div>
                          )}
                          {/* Prix */}
                          <div className="mt-auto pt-2.5 border-t border-gray-50">
                            <p className="text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-0.5">Prix</p>
                            <p className="text-base font-black text-[#1400FF]">
                              {prix.toLocaleString('fr-SN')}
                              <span className="text-[10px] font-normal text-gray-400 ml-1">XOF</span>
                            </p>
                          </div>
                          {/* Bouton */}
                          {isAvail ? (
                            <Link to={`/inscription?programme=${program.id}&lot=${str(bien.numero_lot)}`}
                              className="w-full text-center py-2.5 rounded-xl text-xs font-bold transition-all mt-1 flex items-center justify-center gap-1.5"
                              style={{background:'#EAE7FF',color:'#1400FF'}}
                              onMouseEnter={e=>{e.currentTarget.style.background='#1400FF';e.currentTarget.style.color='#fff';}}
                              onMouseLeave={e=>{e.currentTarget.style.background='#EAE7FF';e.currentTarget.style.color='#1400FF';}}>
                              <ShoppingCart size={11}/> {btnLabel}
                            </Link>
                          ) : (
                            <div className={`w-full text-center py-2.5 rounded-xl text-xs font-bold ${cfg.light} ${cfg.text} mt-1`}>{cfg.label}</div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </>
            )}

            {/* ── MODE LISTE (par lot) ── */}
            {!biensIlotMode && (
              <>
                {/* Toolbar */}
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between mb-6 p-4 bg-gray-50 rounded-2xl">
                  <div className="flex flex-wrap gap-2">
                    {[{l:'Tous',v:''},{l:'Disponibles',v:'disponible'},{l:'Réservés',v:'reserve'}].map(f=>(
                      <button key={f.v} onClick={()=>{setBiensFilter(f.v);setBiensPage(1);}}
                        className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${biensFilter===f.v?'bg-[#1400FF] text-white border-[#1400FF]':'border-gray-200 text-gray-500 hover:border-[#1400FF]/40 hover:text-[#1400FF]'}`}>
                        {f.l}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                      <input type="text" placeholder="N° lot ou îlot…" value={biensSearch}
                        onChange={e=>{setBiensSearch(e.target.value);setBiensPage(1);}}
                        className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-full w-32 focus:outline-none focus:ring-2 focus:ring-[#1400FF]/20 focus:border-[#1400FF] bg-white"/>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between mb-5">
                  <p className="text-xs text-gray-400 font-medium">{loadingBiens?'Chargement…':`${biensTotal.toLocaleString('fr-FR')} lot${biensTotal>1?'s':''}`}</p>
                </div>
                {/* Grid */}
                {loadingBiens ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {Array.from({length:8}).map((_,i)=>(<div key={i} className="bg-gray-100 animate-pulse rounded-2xl h-52"/>))}
                  </div>
                ) : biens.length===0 ? (
                  <div className="text-center py-20 bg-gray-50 rounded-3xl">
                    <Building2 size={44} className="mx-auto mb-4 text-gray-200"/>
                    <p className="text-gray-500 font-semibold">Aucun lot trouvé</p>
                    <button onClick={()=>{setBiensFilter('');setBiensSearch('');setBiensPage(1);}}
                      className="mt-3 text-[#1400FF] text-sm underline font-medium">Réinitialiser</button>
                  </div>
                ) : (
                  <motion.div initial="hidden" animate="visible" variants={stagger}
                    className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    <AnimatePresence mode="popLayout">
                      {biens.map(bien=>{
                        const s=str(bien.statut)||'disponible';
                        const cfg=STATUT[s]||STATUT.disponible;
                        const isAvail=s==='disponible';
                        const prix=Number(bien.prix)||prixDepart;
                        const btnLabel=str(bien.bouton_texte)||'Réserver';
                        return (
                          <motion.div key={bien.id} variants={fadeUp} layout
                            className={`relative bg-white rounded-2xl overflow-hidden border flex flex-col transition-all duration-300 group ${isAvail?'border-gray-100 hover:border-[#1400FF]/30 hover:shadow-xl hover:-translate-y-1':'border-gray-100 opacity-65'}`}>
                            {/* Bande statut top */}
                            <div className={`h-1 w-full ${cfg.bg}`}/>
                            {/* Image ou placeholder enrichi */}
                            <div className="relative overflow-hidden" style={{height:'100px',background:'linear-gradient(135deg,#F8FAFE,#F2F5FB)'}}>
                              {bien.image_url ? (
                                <img src={bien.image_url} alt={`Lot ${str(bien.numero_lot)}`}
                                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                  onError={e=>{e.currentTarget.style.display='none';}}/>
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                                  <Building2 size={22} className="text-[#1400FF]/20"/>
                                  <span className="text-[9px] text-gray-300 font-semibold">Parcelle</span>
                                </div>
                              )}
                              {/* Statut badge */}
                              <div className="absolute top-2 right-2">
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full shadow-sm ${cfg.light} ${cfg.text}`}>{cfg.label}</span>
                              </div>
                              {/* Îlot badge */}
                              {bien.ilot && (
                                <div className="absolute bottom-2 left-2">
                                  <span className="text-[9px] font-bold bg-white/95 text-[#1400FF] px-2 py-0.5 rounded-full border border-[#1400FF]/15 shadow-sm">
                                    Îlot {str(bien.ilot)}
                                  </span>
                                </div>
                              )}
                            </div>
                            <div className="p-3.5 flex flex-col flex-1 gap-1.5">
                              {/* Header lot */}
                              <div className="flex items-center justify-between">
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Lot {str(bien.numero_lot)}</p>
                              </div>
                              {/* Surface */}
                              <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-gray-900 leading-none">{str(bien.surface)||'225'}</span>
                                <span className="text-xs font-semibold text-gray-400">m²</span>
                              </div>
                              {/* Tags */}
                              {(bien.orientation || bien.notes_internes) && (
                                <div className="flex flex-wrap gap-1">
                                  {bien.orientation && (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-gray-50 text-gray-600 border border-gray-100">
                                      {str(bien.orientation)}
                                    </span>
                                  )}
                                  {bien.notes_internes && (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-100">
                                      {str(bien.notes_internes)}
                                    </span>
                                  )}
                                </div>
                              )}
                              {/* Prix */}
                              <div className="mt-auto pt-2 border-t border-gray-50">
                                <p className="text-[9px] text-gray-400 font-bold uppercase mb-0.5">Prix</p>
                                <p className="text-base font-black text-[#1400FF] leading-none">
                                  {prix.toLocaleString('fr-SN')}
                                  <span className="text-[10px] font-normal text-gray-400 ml-1">XOF</span>
                                </p>
                              </div>
                              {/* Bouton */}
                              {isAvail ? (
                                <Link to={`/inscription?programme=${program.id}&lot=${str(bien.numero_lot)}`}
                                  className="w-full text-center py-2.5 mt-1 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                                  style={{background:'#EAE7FF',color:'#1400FF'}}
                                  onMouseEnter={e=>{e.currentTarget.style.background='#1400FF';e.currentTarget.style.color='#fff';}}
                                  onMouseLeave={e=>{e.currentTarget.style.background='#EAE7FF';e.currentTarget.style.color='#1400FF';}}>
                                  <ShoppingCart size={11}/> {btnLabel}
                                </Link>
                              ) : (
                                <div className={`w-full text-center py-2.5 mt-1 rounded-xl text-xs font-bold ${cfg.light} ${cfg.text}`}>{cfg.label}</div>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </motion.div>
                )}
                {/* Pagination */}
                <PaginationSimple
                  currentPage={biensPage}
                  totalPages={totalPages}
                  onPrev={()=>setBiensPage(p=>Math.max(1,p-1))}
                  onNext={()=>setBiensPage(p=>Math.min(totalPages,p+1))}
                />
              </>
            )}
          </div>
        </section>

        {/* ════════════════════════════════════════
            AVANCEMENT CHANTIER — TIMELINE
        ════════════════════════════════════════ */}
        <section id="avancement" className="py-16 bg-[#F5F7FC]">
          <div className="max-w-7xl mx-auto px-5 md:px-10">
            <Sec className="mb-10">
              <SecTitle eyebrow="Avancement chantier" title="Suivi des travaux en temps réel"
                sub="Suivez l'évolution du projet étape par étape"/>
            </Sec>

            {/* Progress card */}
            <Sec delay={0.05}>
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 md:p-8 mb-10">
                <div className="flex flex-col md:flex-row md:items-center gap-6 mb-8">
                  <div className="flex-1">
                    <p className="text-xs font-bold text-[#1400FF] uppercase tracking-wider mb-1">Étape actuelle</p>
                    <h3 className="text-2xl font-black text-[#150E3D]">{avEtape}</h3>
                    {avLiv && <p className="text-sm text-gray-500 mt-1 flex items-center gap-1.5"><Calendar size={13} className="text-[#1400FF]"/>Livraison prévue : <strong className="text-gray-800">{avLiv}</strong></p>}
                    {pc('avancement','') && <p className="text-sm text-gray-500 mt-3 leading-relaxed">{pc('avancement','').split('\n').filter(l=>!l.match(/^Livraison\s*:/)).join(' ')}</p>}
                  </div>
                  <div className="text-center bg-[#1400FF]/5 border border-[#1400FF]/10 rounded-2xl p-6 min-w-[120px]">
                    <span className="text-5xl font-black text-[#1400FF]">{avPct}%</span>
                    <p className="text-xs text-gray-500 font-bold mt-1 uppercase tracking-wider">Réalisé</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-2">
                  <div className="w-full bg-gray-100 rounded-full h-5 overflow-hidden shadow-inner">
                    <motion.div initial={{width:0}} whileInView={{width:`${avPct}%`}} viewport={{once:true}} transition={{duration:1.4,ease:[0.22,1,0.36,1]}}
                      className="h-full bg-gradient-to-r from-[#1400FF] to-[#D38918] rounded-full relative">
                      {avPct>5 && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white text-[10px] font-black">{avPct}%</span>}
                    </motion.div>
                  </div>
                  <div className="flex justify-between text-[10px] text-gray-400 font-semibold px-0.5">
                    <span>Lancement</span><span>Mi-parcours</span><span>Livraison</span>
                  </div>
                </div>

                {/* Stages */}
                <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    {label:'Études',         done:true,  Icon:FileText  },
                    {label:'Terrassement',   done:true,  Icon:Hammer    },
                    {label:'Voirie',         done:avPct>=40, Icon:Car   },
                    {label:'Réseaux',        done:avPct>=60, Icon:Zap   },
                    {label:'Fondations',     done:avPct>=80, Icon:Building2 },
                    {label:'Livraison',      done:avPct>=100,Icon:Award },
                  ].map(({label,done,Icon})=>(
                    <div key={label} className={`flex flex-col items-center gap-2 p-3 rounded-2xl border text-center transition-all ${done?'bg-[#1400FF]/5 border-[#1400FF]/20':'bg-gray-50 border-gray-100 opacity-50'}`}>
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${done?'bg-[#1400FF] shadow-md shadow-[#1400FF]/30':'bg-gray-200'}`}>
                        <Icon size={16} className={done?'text-white':'text-gray-400'}/>
                      </div>
                      <span className={`text-xs font-bold ${done?'text-[#1400FF]':'text-gray-400'}`}>{label}</span>
                      {done && <CheckCircle2 size={12} className="text-emerald-500"/>}
                    </div>
                  ))}
                </div>
              </div>
            </Sec>

            {/* Timeline updates */}
            {updates.length>0 && (
              <div className="relative">
                <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-gradient-to-b from-[#1400FF] via-[#1400FF]/30 to-transparent"/>
                <motion.div initial="hidden" whileInView="visible" viewport={{once:true}} variants={stagger} className="space-y-5">
                  {updates.map(u=>(
                    <motion.div key={u.id} variants={fadeUp} className="flex gap-6 pl-14 relative">
                      <div className="absolute left-[13px] top-3 w-4 h-4 rounded-full bg-[#1400FF] border-[3px] border-white shadow-lg shadow-[#1400FF]/30"/>
                      <div className="flex-1 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h4 className="font-bold text-gray-900">{str(u.titre||u.title)}</h4>
                          {u.pourcentage && <Badge className="bg-[#1400FF]/10 text-[#1400FF] border-none shrink-0">{u.pourcentage}%</Badge>}
                        </div>
                        <p className="text-[11px] text-[#1400FF] font-bold uppercase tracking-wide mb-2">{new Date(u.created).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}</p>
                        <p className="text-gray-500 text-sm leading-relaxed">{str(u.description)}</p>
                        {u.photos?.length>0 && (
                          <div className="flex gap-2 mt-3 flex-wrap">
                            {u.photos.slice(0,4).map((p,pi)=>(<img key={pi} src={pb.files.getUrl(u,p)} alt="" className="w-14 h-14 object-cover rounded-xl border border-gray-100"/>))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
                {updatesMore && (
                  <div className="mt-6 text-center pl-14">
                    <Button variant="outline" onClick={()=>setUpdatesPage(p=>p+1)} disabled={updatesLoading}>{updatesLoading?'Chargement…':'Voir les mises à jour précédentes'}</Button>
                  </div>
                )}
              </div>
            )}

            {/* Empty state */}
            {updates.length===0&&!updatesLoading && (
              <div className="bg-white border border-dashed border-gray-200 rounded-3xl p-14 text-center">
                <Calendar size={40} className="mx-auto mb-3 text-gray-200"/>
                <p className="text-gray-500 font-semibold">Mises à jour à venir</p>
                <p className="text-gray-400 text-sm mt-1">Les actualités du chantier seront publiées ici.</p>
              </div>
            )}
          </div>
        </section>

        {/* ════════════════════════════════════════
            PLAN DE MASSE
        ════════════════════════════════════════ */}
        {planImg && (
          <section className="py-14 bg-white">
            <div className="max-w-7xl mx-auto px-5 md:px-10">
              <Sec className="mb-8"><SecTitle eyebrow="Plan" title="Plan de masse officiel"/></Sec>
              <Sec delay={0.1}>
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
                  <div role="button" tabIndex={0} aria-label="Agrandir le plan de masse"
                    className="relative group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    onClick={()=>setPlanLb(true)}
                    onKeyDown={(e)=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); setPlanLb(true);} }}>
                    <img src={planImg} alt="Plan de masse" className="w-full max-h-[500px] object-contain bg-gray-50 group-hover:scale-[1.01] transition-transform duration-500"/>
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all flex items-center justify-center">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 backdrop-blur-sm px-5 py-2.5 rounded-full flex items-center gap-2 font-bold text-gray-800 shadow-xl">
                        <Eye size={16}/> Agrandir le plan
                      </div>
                    </div>
                  </div>
                  <div className="p-4 flex items-center justify-between border-t border-gray-100">
                    <p className="text-sm text-gray-600 font-medium">Plan officiel — {str(program.titre)}</p>
                    {pageContent['plan_masse']?.description && (
                      <a href={pageContent['plan_masse'].description} download className="flex items-center gap-1.5 text-xs font-bold text-[#1400FF] hover:underline">
                        <Download size={13}/> Télécharger
                      </a>
                    )}
                  </div>
                </div>
              </Sec>
            </div>
          </section>
        )}

        {/* ════════════════════════════════════════
            ÉQUIPEMENTS
        ════════════════════════════════════════ */}
        <section className="py-16 bg-[#F5F7FC]">
          <div className="max-w-7xl mx-auto px-5 md:px-10">
            <Sec className="mb-10">
              <SecTitle eyebrow="Équipements & Services" title="Tout le confort d'un quartier moderne"
                sub="Le programme intègre toutes les infrastructures nécessaires à une vie de qualité"/>
            </Sec>
            <motion.div initial="hidden" whileInView="visible" viewport={{once:true}} variants={stagger}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {amenities.map((a,i)=>{
                const Icon=a.Icon;
                return (
                  <motion.div key={i} variants={fadeUp}
                    className="flex flex-col items-center gap-3 p-5 bg-white rounded-2xl border border-gray-100 hover:border-[#1400FF]/20 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group cursor-default text-center">
                    <div className={`w-12 h-12 rounded-2xl ${a.cols.bg} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                      <Icon size={22} className={a.cols.ic}/>
                    </div>
                    <span className="text-sm font-semibold text-gray-700 leading-tight">{a.label}</span>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Conditions — masquées si aucun avantage en base */}
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-4">
              {featuresList.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 p-6">
                  <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-600"/>Conditions d'accès</h3>
                  <div className="space-y-2">
                    {featuresList.map((item,i)=>(
                      <div key={i} className="flex items-start gap-3">
                        <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                          <CheckCircle2 size={11} className="text-emerald-600"/>
                        </div>
                        <span className="text-sm text-gray-700">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="bg-gradient-to-br from-[#150E3D] to-[#1400FF] rounded-2xl p-6 text-white">
                <Star size={22} className="text-[#D38918] mb-3" fill="#D38918"/>
                <h3 className="font-bold text-lg mb-2">Opportunité exceptionnelle</h3>
                <p className="text-white/65 text-sm leading-relaxed mb-5">Zone en plein développement sur la RN2. Fort potentiel de valorisation pour les investisseurs et propriétaires.</p>
                <Link to={`/inscription?programme=${program.id}`}
                  className="inline-flex items-center gap-2 bg-white text-[#1400FF] px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-white/90 transition-colors">
                  <ShoppingCart size={14}/> Je m'inscris
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════
            FINANCEMENT
        ════════════════════════════════════════ */}
        <section id="financement" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-5 md:px-10">
            <Sec className="mb-10">
              <SecTitle eyebrow="Financement bancaire" title="Devenez propriétaire à votre rythme"
                sub="Solutions de financement adaptées à tous les profils"/>
            </Sec>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* CBAO info */}
              <Sec variants={slideL}>
                <div className="bg-white rounded-3xl border border-gray-200 p-6 h-full">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center">
                      <Landmark size={22} className="text-blue-600"/>
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">Partenaire bancaire</h3>
                      <p className="text-xs text-gray-400">Crédit immobilier facilité pour tous</p>
                    </div>
                  </div>
                  {pc('financement_parcelles') ? (
                    <p className="text-sm text-gray-600 leading-relaxed mb-5">{pc('financement_parcelles')}</p>
                  ) : (
                    <div className="space-y-3 mb-5">
                      {[
                        {label:'Apport minimum',  value:'500 000 XOF',  icon:'💰'},
                        {label:'Durée maximale',  value:"Jusqu'à 25 ans", icon:'📅'},
                        {label:'Taux indicatif',  value:'~7,5% / an',    icon:'📊'},
                        {label:'Réponse bancaire',    value:'5 à 10 jours',  icon:'⚡'},
                        {label:'Accompagnement', value:'CPI inclus',     icon:'🤝'},
                      ].map(({label,value,icon})=>(
                        <div key={label} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                          <span className="text-sm text-gray-600">{icon} {label}</span>
                          <span className="text-sm font-bold text-gray-900">{value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Steps */}
                  <div className="bg-blue-50 rounded-2xl p-4">
                    <p className="text-xs font-bold text-blue-800 mb-3">Processus en 4 étapes</p>
                    <div className="space-y-2">
                      {['Réservation du lot','Constitution du dossier de financement','Validation et accord de financement','Signature et remise des clés'].map((s,i)=>(
                        <div key={i} className="flex items-center gap-2 text-xs text-blue-700">
                          <span className="w-5 h-5 rounded-full bg-[#1400FF] text-white flex items-center justify-center font-black shrink-0">{i+1}</span>
                          {s}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Sec>

              {/* Estimateur */}
              <Sec variants={slideR}>
                <div className="bg-white rounded-3xl border border-gray-200 p-6 h-full">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-[#1400FF]/10 flex items-center justify-center">
                      <Calculator size={22} className="text-[#1400FF]"/>
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">Estimateur de mensualités</h3>
                      <p className="text-xs text-gray-400">Simulation indicative · Taux partenaire ~7,5%/an</p>
                    </div>
                  </div>
                  <div className="space-y-5 mb-6">
                    {[
                      {label:'Prix du bien',label2:`${simPrix.toLocaleString('fr-SN')} XOF`,min:1000000,max:50000000,step:500000,val:simPrix,set:setSimPrix},
                      {label:'Apport personnel',label2:`${simApport}% · ${(simPrix*simApport/100).toLocaleString('fr-SN')} XOF`,min:10,max:50,step:5,val:simApport,set:setSimApport},
                      {label:'Durée du crédit',label2:`${simDuree} ans`,min:5,max:25,step:1,val:simDuree,set:setSimDuree},
                    ].map(({label,label2,min,max,step,val,set})=>(
                      <div key={label}>
                        <div className="flex justify-between mb-2">
                          <span className="text-xs font-bold text-gray-600">{label}</span>
                          <span className="text-xs font-black text-[#1400FF]">{label2}</span>
                        </div>
                        <input type="range" min={min} max={max} step={step} value={val} onChange={e=>set(Number(e.target.value))} className="w-full accent-[#1400FF] cursor-pointer"/>
                      </div>
                    ))}
                  </div>

                  {/* Result */}
                  <div className="bg-gradient-to-br from-[#150E3D] to-[#1400FF] rounded-2xl p-5 text-white text-center">
                    <p className="text-white/60 text-xs font-bold uppercase tracking-wider mb-1">Mensualité estimée</p>
                    <p className="text-5xl font-black mb-0.5">{Math.round(mensualite).toLocaleString('fr-SN')}</p>
                    <p className="text-white/60 text-sm">XOF / mois</p>
                    <div className="mt-3 pt-3 border-t border-white/15 text-xs text-white/50">
                      Montant emprunté : <span className="text-white font-bold">{(simPrix*(1-simApport/100)).toLocaleString('fr-SN')} XOF</span>
                    </div>
                  </div>
                  <p className="mt-2 text-[10px] text-gray-400 text-center">Estimation indicative. Contactez-nous pour une simulation personnalisée.</p>
                </div>
              </Sec>
            </div>

            {/* Multi-scenario table */}
            <Sec delay={0.1}>
              <div className="bg-white rounded-3xl border border-gray-200 p-6 overflow-x-auto">
                <p className="font-bold text-gray-900 mb-4 flex items-center gap-2"><Calculator size={16} className="text-[#1400FF]"/>Comparaison de scénarios · Prix {simPrix.toLocaleString('fr-SN')} XOF · Apport {simApport}%</p>
                <table className="w-full text-sm min-w-[400px]">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-2 text-xs font-bold text-gray-400 uppercase">Durée</th>
                      <th className="text-right py-2 text-xs font-bold text-gray-400 uppercase">Mensualité</th>
                      <th className="text-right py-2 text-xs font-bold text-gray-400 uppercase">Coût total</th>
                      <th className="text-right py-2 text-xs font-bold text-gray-400 uppercase">Intérêts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[5,10,15,20,25].map(ans=>{
                      const p=simPrix*(1-simApport/100);
                      const r=7.5/100/12; const n=ans*12;
                      const m=Math.round(r===0?p/n:(p*r)/(1-Math.pow(1+r,-n)));
                      const total=m*n; const interets=total-p;
                      const isCurrent=ans===simDuree;
                      return (
                        <tr key={ans} tabIndex={0} aria-label={`Simuler sur ${ans} ans`} aria-current={isCurrent}
                          className={`border-b border-gray-50 last:border-0 cursor-pointer hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isCurrent?'bg-[#1400FF]/5':''}`}
                          onClick={()=>setSimDuree(ans)}
                          onKeyDown={(e)=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); setSimDuree(ans);} }}>
                          <td className={`py-3 font-bold ${isCurrent?'text-[#1400FF]':'text-gray-700'}`}>{ans} ans {isCurrent&&<span className="text-[10px] bg-[#1400FF]/10 text-[#1400FF] px-1.5 py-0.5 rounded-full ml-1">actuel</span>}</td>
                          <td className={`py-3 text-right font-black ${isCurrent?'text-[#1400FF]':'text-gray-900'}`}>{m.toLocaleString('fr-SN')} XOF</td>
                          <td className="py-3 text-right text-gray-600">{total.toLocaleString('fr-SN')} XOF</td>
                          <td className="py-3 text-right text-gray-400">{interets.toLocaleString('fr-SN')} XOF</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="text-[10px] text-gray-300 mt-3 text-center">* Simulation indicative. Les conditions réelles (taux, durée, mensualité) sont fixées par la banque partenaire après analyse de votre dossier.</p>
              </div>
            </Sec>
          </div>
        </section>

        {/* ════════════════════════════════════════
            TÉMOIGNAGES + RÉASSURANCE
        ════════════════════════════════════════ */}
        {temoignages.length>0 && (
          <section className="py-16 bg-[#F5F7FC]">
            <div className="max-w-7xl mx-auto px-5 md:px-10">
              <Sec className="mb-10 text-center">
                <SecTitle eyebrow="Témoignages" title="Ils ont choisi ce programme" center sub="La confiance de nos clients est notre meilleur atout"/>
              </Sec>
              <motion.div initial="hidden" whileInView="visible" viewport={{once:true}} variants={stagger}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {temoignages.map((t,i)=>(
                  <motion.div key={i} variants={fadeUp}
                    className="bg-white rounded-3xl border border-gray-100 p-6 hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#1400FF]/10 flex items-center justify-center shrink-0 overflow-hidden">
                        {t.image_url ? <img src={t.image_url} alt={t.nom} className="w-full h-full object-cover"/> : <span className="text-[#1400FF] font-black text-xl">{t.nom?.[0]||'?'}</span>}
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">{t.nom}</p>
                        {t.role && <p className="text-xs text-[#1400FF] font-semibold">{t.role}</p>}
                        <Stars n={t.note}/>
                      </div>
                    </div>
                    <div className="relative flex-1">
                      <Quote size={22} className="text-[#1400FF]/10 absolute -top-1 -left-1" fill="currentColor"/>
                      <p className="text-gray-600 text-sm leading-relaxed pl-5 italic">"{t.text}"</p>
                    </div>
                    <div className="flex flex-wrap gap-2 border-t border-gray-50 pt-3">
                      {t.type && <span className="text-[10px] font-bold bg-[#1400FF]/8 text-[#1400FF] px-2 py-0.5 rounded-full">{t.type}</span>}
                      {t.ville && <span className="text-[10px] font-bold bg-gray-50 text-gray-500 px-2 py-0.5 rounded-full flex items-center gap-1"><MapPin size={9}/>{t.ville}</span>}
                      {t.date && <span className="text-[10px] text-gray-400 ml-auto">{t.date}</span>}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </section>
        )}

        {/* ════════════════════════════════════════
            DOCUMENTS
        ════════════════════════════════════════ */}
        {documents.length>0 && (
          <section className="py-12 bg-white">
            <div className="max-w-7xl mx-auto px-5 md:px-10">
              <Sec className="mb-6"><SecTitle eyebrow="Documents" title="Téléchargez nos ressources"/></Sec>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {documents.map((doc,i)=>(
                  <a key={i} href={str(doc.image_url)||'#'} target="_blank" rel="noopener noreferrer" download
                    className="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-2xl hover:border-[#1400FF]/30 hover:shadow-md transition-all group">
                    <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center shrink-0 group-hover:bg-[#1400FF] group-hover:scale-105 transition-all">
                      <FileText size={20} className="text-red-500 group-hover:text-white transition-colors"/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 text-sm truncate">{str(doc.title)||`Document ${i+1}`}</p>
                      <p className="text-xs text-gray-400">{str(doc.description)||'PDF · Télécharger'}</p>
                    </div>
                    <Download size={16} className="text-gray-300 group-hover:text-[#1400FF] transition-colors shrink-0"/>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ════════════════════════════════════════
            CTA FINAL — IMMERSIF
        ════════════════════════════════════════ */}
        <section className="relative overflow-hidden">
          {/* Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-[#150E3D] via-[#1400FF] to-[#0C00A8]"/>
          {coverUrl && <div className="absolute inset-0 opacity-10" style={{backgroundImage:`url(${coverUrl})`,backgroundSize:'cover',backgroundPosition:'center',mixBlendMode:'overlay'}}/>}
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-white/5 -translate-y-1/2 translate-x-1/3"/>
          <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full bg-[#D38918]/10 translate-y-1/2 -translate-x-1/3"/>

          <div className="relative max-w-7xl mx-auto px-5 md:px-10 py-24 text-center">
            <Sec>
              <motion.div initial="hidden" whileInView="visible" viewport={{once:true}} variants={stagger}>
                <motion.p variants={fadeUp} className="text-[#D38918] text-xs font-bold uppercase tracking-[.3em] mb-4">Ne manquez pas cette opportunité</motion.p>
                <motion.h2 variants={fadeUp} className="text-4xl md:text-6xl font-black text-white leading-[1.0] mb-5 max-w-3xl mx-auto">
                  Réservez votre lot avant épuisement des disponibilités
                </motion.h2>
                <motion.p variants={fadeUp} className="text-white/60 text-base md:text-lg max-w-2xl mx-auto mb-4">
                  {pc('cta', Number(biensStats.disponible) > 0
                    ? `Plus de ${Number(biensStats.disponible).toLocaleString('fr-SN')} lots disponibles à partir de ${prixDepart.toLocaleString('fr-SN')} XOF. Titre foncier garanti, financement bancaire facilité.`
                    : `Lots disponibles à partir de ${prixDepart.toLocaleString('fr-SN')} XOF. Titre foncier garanti, financement bancaire facilité.`)}
                </motion.p>

                {/* Trust strip */}
                <motion.div variants={fadeUp} className="flex flex-wrap justify-center gap-5 mb-10 mt-2">
                  {[
                    {Icon:CheckCircle2, label:'Titre foncier garanti'},
                    {Icon:Shield,       label:'Financement bancaire'},
                    {Icon:Award,        label:"+10 ans d'expérience"},
                    {Icon:Users,        label:'Accompagnement personnalisé'},
                  ].map(({Icon,label})=>(
                    <div key={label} className="flex items-center gap-2 text-white/70 text-sm">
                      <Icon size={15} className="text-[#D38918]"/> {label}
                    </div>
                  ))}
                </motion.div>

                <motion.div variants={fadeUp} className="flex flex-wrap justify-center gap-4">
                  <Link to={`/inscription?programme=${program.id}`}
                    className="inline-flex items-center gap-2 bg-white text-[#1400FF] hover:bg-white/90 px-10 py-5 rounded-2xl font-black text-base shadow-2xl shadow-black/30 hover:scale-[1.02] transition-all">
                    <ShoppingCart size={18}/> Je m'inscris maintenant
                  </Link>
                  <button onClick={()=>document.getElementById('lots-section')?.scrollIntoView({behavior:'smooth'})}
                    className="inline-flex items-center gap-2 border-2 border-white/30 text-white hover:bg-white/10 px-8 py-5 rounded-2xl font-bold text-base transition-all">
                    <Grid3X3 size={17}/> Voir les lots
                  </button>
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-[#25D366]/20 border border-[#25D366]/40 text-white hover:bg-[#25D366]/30 px-8 py-5 rounded-2xl font-bold text-base transition-all">
                    <Phone size={17}/> WhatsApp conseiller
                  </a>
                  <Link to="/contact"
                    className="inline-flex items-center gap-2 border-2 border-[#D38918]/40 text-[#D38918] hover:bg-[#D38918]/10 px-8 py-5 rounded-2xl font-bold text-base transition-all">
                    <Mail size={17}/> Demander la brochure
                  </Link>
                </motion.div>
              </motion.div>
            </Sec>
          </div>
        </section>

      </main>

      {/* ════════ LIGHTBOX ════════ */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 z-[200] bg-black/97 flex items-center justify-center"
            onClick={()=>setLightboxOpen(false)}>
            <motion.div initial={{scale:0.93}} animate={{scale:1}} exit={{scale:0.93}}
              className="relative max-w-5xl w-full mx-4" onClick={e=>e.stopPropagation()}>
              <img src={fphotos[lightboxIndex]?.src} alt={fphotos[lightboxIndex]?.caption || 'Photo du programme'} className="w-full max-h-[80vh] object-contain rounded-2xl"/>
              <div className="absolute inset-y-0 left-0 flex items-center pl-3">
                <button type="button" aria-label="Image précédente" onClick={()=>setLightboxIndex(p=>Math.max(0,p-1))} disabled={lightboxIndex===0}
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 disabled:opacity-20 flex items-center justify-center transition-colors">
                  <ChevronLeft size={20} className="text-white"/>
                </button>
              </div>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                <button type="button" aria-label="Image suivante" onClick={()=>setLightboxIndex(p=>Math.min(fphotos.length-1,p+1))} disabled={lightboxIndex>=fphotos.length-1}
                  className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 disabled:opacity-20 flex items-center justify-center transition-colors">
                  <ChevronRight size={20} className="text-white"/>
                </button>
              </div>
              <button type="button" aria-label="Fermer" onClick={()=>setLightboxOpen(false)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition-colors">
                <X size={16} className="text-white"/>
              </button>
              <p className="text-center text-white/70 text-xs mt-3">{lightboxIndex+1}/{fphotos.length} — {fphotos[lightboxIndex]?.caption}</p>
              <div className="flex justify-center gap-1.5 mt-3 overflow-x-auto pb-2">
                {fphotos.slice(0,12).map((p,i)=>(
                  <button key={i} type="button" aria-label={`Voir la photo ${i+1}`} onClick={()=>setLightboxIndex(i)}
                    className={`w-11 h-11 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${i===lightboxIndex?'border-[#D38918] scale-110':'border-white/15 opacity-50 hover:opacity-100'}`}>
                    <img src={p.src} alt="" className="w-full h-full object-cover"/>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Plan lightbox */}
      <AnimatePresence>
        {planLb && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            className="fixed inset-0 z-[200] bg-black/97 flex items-center justify-center p-4"
            onClick={()=>setPlanLb(false)}>
            <motion.div initial={{scale:0.93}} animate={{scale:1}} exit={{scale:0.93}}
              className="relative max-w-5xl w-full" onClick={e=>e.stopPropagation()}>
              <img src={planImg} alt="Plan de masse" className="w-full max-h-[90vh] object-contain rounded-2xl"/>
              <button type="button" aria-label="Fermer" onClick={()=>setPlanLb(false)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center">
                <X size={16} className="text-white"/>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer/>
    </div>
  );
}
