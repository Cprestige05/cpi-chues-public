
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { useOutletContext } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient.js';
import {
  Activity, MapPin, HardHat, AlertTriangle, RefreshCw, Hammer,
  Maximize2, MessageSquare, CheckCircle2, Clock, ChevronLeft,
  ChevronRight, Download, X, Camera, Bell, BellOff
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { logDebug, logError } from '@/lib/debugUtils.js';
import BeforeAfterSlider from '@/components/BeforeAfterSlider.jsx';

const LS_NOTIF_KEY   = 'cpi_notif_enabled';
const LS_PHOTO_COUNT = 'cpi_last_photo_count';
const LS_LAST_VISIT  = 'cpi_last_suivi_visit';

const PHASE_ORDER = ['Fondations', 'Élévation', 'Toiture', 'Finitions', 'Livraison'];

const PHASE_WEIGHTS = {
  'Fondations': 20,
  'Élévation':  40,
  'Toiture':    60,
  'Finitions':  80,
  'Livraison':  100,
};

const phaseColors = {
  'Fondations': 'bg-blue-100 text-blue-800 border-blue-200',
  'Élévation':  'bg-orange-100 text-orange-800 border-orange-200',
  'Toiture':    'bg-purple-100 text-purple-800 border-purple-200',
  'Finitions':  'bg-green-100 text-green-800 border-green-200',
  'Livraison':  'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const phaseDotColors = {
  'Fondations': 'bg-blue-500',
  'Élévation':  'bg-orange-500',
  'Toiture':    'bg-purple-500',
  'Finitions':  'bg-green-500',
  'Livraison':  'bg-emerald-500',
};

// ─── Lightbox Component ────────────────────────────────────────────────────────
const Lightbox = ({ photos, initialIndex, onClose }) => {
  const [current, setCurrent] = useState(initialIndex || 0);

  const prev = () => setCurrent(i => (i - 1 + photos.length) % photos.length);
  const next = () => setCurrent(i => (i + 1) % photos.length);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [photos.length]);

  const photo = photos[current];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl p-0 overflow-hidden bg-black/95 border-none">
        <div className="relative flex flex-col">
          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-3 bg-black/60">
            <div className="flex flex-col">
              {photo.phase && (
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full w-fit mb-1 ${phaseColors[photo.phase] || 'bg-muted text-foreground'}`}>
                  {photo.phase}
                </span>
              )}
              {photo.date && (
                <span className="text-white/60 text-xs">
                  {new Date(photo.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-white/60 text-sm">{current + 1} / {photos.length}</span>
              <a
                href={photo.url}
                download
                target="_blank"
                rel="noreferrer"
                className="text-white/70 hover:text-white transition-colors p-1"
                title="Télécharger"
              >
                <Download size={18} />
              </a>
              <button onClick={onClose} className="text-white/70 hover:text-white transition-colors p-1">
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Image */}
          <div className="relative flex items-center justify-center bg-black min-h-[50vh]">
            <img
              src={photo.url}
              alt={`Photo ${current + 1}`}
              className="max-h-[75vh] w-auto max-w-full object-contain"
            />

            {photos.length > 1 && (
              <>
                <button
                  onClick={prev}
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/80 text-white rounded-full p-2 transition-colors"
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  onClick={next}
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/80 text-white rounded-full p-2 transition-colors"
                >
                  <ChevronRight size={22} />
                </button>
              </>
            )}
          </div>

          {/* Thumbnails strip */}
          {photos.length > 1 && (
            <div className="flex gap-2 px-4 py-3 bg-black/60 overflow-x-auto">
              {photos.map((p, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`shrink-0 w-14 h-10 rounded overflow-hidden border-2 transition-colors ${
                    i === current ? 'border-[#C8A96E]' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={p.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

// ─── Phase Stepper ─────────────────────────────────────────────────────────────
const PhaseStepper = ({ updates }) => {
  // Determine the most advanced phase
  const phasesWithUpdates = new Set(updates.map(u => u.phase).filter(Boolean));

  const currentPhaseIndex = (() => {
    for (let i = PHASE_ORDER.length - 1; i >= 0; i--) {
      if (phasesWithUpdates.has(PHASE_ORDER[i])) return i;
    }
    return -1;
  })();

  const latestUpdate = updates[0];
  const currentPhaseName = currentPhaseIndex >= 0 ? PHASE_ORDER[currentPhaseIndex] : null;

  // Avancement of current phase
  const currentPhaseUpdates = currentPhaseName
    ? updates.filter(u => u.phase === currentPhaseName)
    : [];
  const currentAvancement = currentPhaseUpdates.length > 0
    ? (currentPhaseUpdates[0].avancement || currentPhaseUpdates[0].pourcentage_avancement || 0)
    : 0;

  return (
    <div className="w-full">
      <div className="flex items-center w-full">
        {PHASE_ORDER.map((phase, i) => {
          const isCompleted = i < currentPhaseIndex;
          const isCurrent = i === currentPhaseIndex;
          const isFuture = i > currentPhaseIndex;

          return (
            <React.Fragment key={phase}>
              {/* Step */}
              <div className="flex flex-col items-center flex-shrink-0">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all
                    ${isCompleted ? 'bg-green-500 border-green-500 text-white'
                      : isCurrent ? 'bg-amber-400 border-amber-400 text-white animate-pulse'
                      : 'bg-muted border-border text-muted-foreground'
                    }`}
                >
                  {isCompleted ? <CheckCircle2 size={14} /> : i + 1}
                </div>
                <span className={`text-[10px] mt-1.5 font-medium text-center max-w-[60px] leading-tight
                  ${isCompleted ? 'text-green-600' : isCurrent ? 'text-amber-600' : 'text-muted-foreground'}`}>
                  {phase}
                </span>
                {isCurrent && (
                  <span className="text-[10px] text-amber-600 font-bold mt-0.5">{currentAvancement}%</span>
                )}
              </div>

              {/* Connector line */}
              {i < PHASE_ORDER.length - 1 && (
                <div className="flex-1 h-0.5 mx-1 mb-5">
                  <div className={`h-full rounded ${isCompleted ? 'bg-green-400' : 'bg-border'}`} />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

// ─── Main Component ────────────────────────────────────────────────────────────
const ClientSuiviPage = () => {
  const context = useOutletContext() || {};
  const registration = context?.registration;

  const [updates, setUpdates]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [lightbox, setLightbox]     = useState(null); // { photos: [], index: 0 }
  const [notifEnabled, setNotifEnabled] = useState(
    () => localStorage.getItem(LS_NOTIF_KEY) === 'true'
  );
  // ISO timestamp of the last visit — photos added after this are "new"
  const lastVisitRef = useRef(localStorage.getItem(LS_LAST_VISIT) || null);

  const fetchUpdates = useCallback(async () => {
    if (!registration?.id) {
      logDebug('ClientSuiviPage', 'No registration, skipping fetch');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const records = await pb.collection('chantier_updates').getFullList({
        filter: `registration_id = "${registration.id}"`,
        sort: '-created',
        $autoCancel: false,
      });
      logDebug('ClientSuiviPage', `Fetched ${records.length} chantier updates`);
      setUpdates(records);
    } catch (err) {
      if (err.status === 404) {
        setUpdates([]);
      } else {
        logError('ClientSuiviPage', err);
        setError("Impossible de charger les mises à jour du chantier.");
      }
    } finally {
      setLoading(false);
    }
  }, [registration?.id]);

  // ─── Record visit timestamp on mount ────────────────────────────────────────
  useEffect(() => {
    // After a small delay so we can first compare, then update the timestamp
    const timer = setTimeout(() => {
      localStorage.setItem(LS_LAST_VISIT, new Date().toISOString());
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // ─── Push notification: check for new photos after data loads ───────────────
  useEffect(() => {
    if (loading || updates.length === 0) return;

    const totalPhotos = updates.reduce((sum, u) => sum + (u.photos?.length || 0), 0);
    const prevCount = parseInt(localStorage.getItem(LS_PHOTO_COUNT) || '0', 10);

    if (
      notifEnabled &&
      Notification.permission === 'granted' &&
      prevCount > 0 &&
      totalPhotos > prevCount
    ) {
      const diff = totalPhotos - prevCount;
      new Notification('CPI Immobilier — Nouvelles photos', {
        body: `${diff} nouvelle${diff > 1 ? 's' : ''} photo${diff > 1 ? 's' : ''} ajoutée${diff > 1 ? 's' : ''} sur votre chantier.`,
        icon: '/favicon.ico',
      });
    }

    localStorage.setItem(LS_PHOTO_COUNT, String(totalPhotos));
  }, [loading, updates, notifEnabled]);

  const handleNotifToggle = async () => {
    if (notifEnabled) {
      setNotifEnabled(false);
      localStorage.setItem(LS_NOTIF_KEY, 'false');
      return;
    }
    if (!('Notification' in window)) {
      alert("Les notifications ne sont pas supportées par votre navigateur.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setNotifEnabled(true);
      localStorage.setItem(LS_NOTIF_KEY, 'true');
    } else {
      alert("Permission refusée. Vous pouvez l'activer dans les paramètres de votre navigateur.");
    }
  };

  useEffect(() => {
    fetchUpdates();
  }, [fetchUpdates]);

  // Real-time subscription
  useEffect(() => {
    if (!registration?.id) return;

    let unsub;
    pb.collection('chantier_updates').subscribe('*', (e) => {
      if (e.record.registration_id !== registration.id) return;
      if (e.action === 'create') {
        setUpdates(prev => [e.record, ...prev]);
      } else if (e.action === 'update') {
        setUpdates(prev => prev.map(u => u.id === e.record.id ? e.record : u));
      } else if (e.action === 'delete') {
        setUpdates(prev => prev.filter(u => u.id !== e.record.id));
      }
    }).then(u => { unsub = u; }).catch(console.error);

    return () => {
      if (unsub) unsub();
      else pb.collection('chantier_updates').unsubscribe('*');
    };
  }, [registration?.id]);

  // ─── Derived: global progress ────────────────────────────────────────────────
  const mostAdvancedPhaseIndex = (() => {
    for (let i = PHASE_ORDER.length - 1; i >= 0; i--) {
      if (updates.some(u => u.phase === PHASE_ORDER[i])) return i;
    }
    return -1;
  })();

  const globalProgress = mostAdvancedPhaseIndex >= 0
    ? PHASE_WEIGHTS[PHASE_ORDER[mostAdvancedPhaseIndex]]
    : 0;

  // ─── Derived: all photos flat list (for gallery) ─────────────────────────────
  const allPhotosFlat = updates.flatMap(update =>
    (update.photos || []).map(fn => ({
      url: pb.files.getUrl(update, fn),
      phase: update.phase,
      date: update.created,
    }))
  );

  // Photos grouped by phase (with isNew flag)
  const photosByPhase = PHASE_ORDER.reduce((acc, phase) => {
    const phaseUpdates = updates.filter(u => u.phase === phase);
    const photos = phaseUpdates.flatMap(update => {
      const isNew = lastVisitRef.current
        ? new Date(update.created) > new Date(lastVisitRef.current)
        : false;
      return (update.photos || []).map((fn) => ({
        url: pb.files.getUrl(update, fn),
        phase,
        date: update.created,
        updateId: update.id,
        isNew,
      }));
    });
    if (photos.length > 0) acc[phase] = photos;
    return acc;
  }, {});

  const openLightbox = (photos, index) => setLightbox({ photos, index });

  // ─── Error state ─────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <AlertTriangle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-2">Erreur de chargement</h2>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button onClick={fetchUpdates} className="gap-2">
          <RefreshCw size={16} /> Réessayer
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Helmet><title>Suivi Chantier | CPI Immobilier</title></Helmet>

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Suivi de Chantier</h1>
          <p className="text-muted-foreground mt-1">Suivez l'avancement de la construction de votre bien en temps réel.</p>
        </div>
        <div className="flex items-center gap-3">
          {registration?.program && (
            <Badge variant="secondary" className="px-4 py-2 text-sm font-medium rounded-full">
              <MapPin className="w-4 h-4 mr-2" /> {registration.program}
            </Badge>
          )}
          <Button
            variant={notifEnabled ? 'default' : 'outline'}
            size="sm"
            onClick={handleNotifToggle}
            className="gap-2"
            title={notifEnabled ? 'Désactiver les notifications' : 'Activer les notifications'}
          >
            {notifEnabled ? <Bell size={15} /> : <BellOff size={15} />}
            <span className="hidden sm:inline">
              {notifEnabled ? 'Notifications activées' : 'Activer les notifications'}
            </span>
          </Button>
          <Button variant="ghost" size="icon" onClick={fetchUpdates} title="Rafraîchir">
            <RefreshCw size={16} />
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : updates.length === 0 ? (
        /* ── Empty state ── */
        <Card className="border-dashed bg-muted/20 border-2">
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mb-5">
              <HardHat className="w-10 h-10 text-amber-400" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Votre chantier n'a pas encore démarré</h3>
            <p className="text-muted-foreground mt-2 max-w-md text-sm">
              Les mises à jour apparaîtront ici dès le début des travaux de construction.
              Vous serez notifié à chaque nouvelle publication.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">

          {/* ── A) Phase progress stepper ── */}
          <Card className="shadow-sm">
            <CardContent className="p-6">
              <h3 className="font-bold text-foreground mb-5 flex items-center gap-2 text-base">
                <Clock size={18} className="text-[#C8A96E]" />
                Phases de construction
              </h3>
              <PhaseStepper updates={updates} />
            </CardContent>
          </Card>

          {/* ── B) Global progress bar ── */}
          <Card className="shadow-sm border-[#8B1A1A]/20 bg-[#8B1A1A]/5">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-foreground flex items-center gap-2">
                  <Activity className="text-[#8B1A1A]" size={20} />
                  Avancement global
                </h3>
                <span className="text-2xl font-bold text-[#8B1A1A]">{globalProgress}%</span>
              </div>
              <div className="h-4 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{
                    width: `${globalProgress}%`,
                    background: 'linear-gradient(90deg, #8B1A1A, #C8A96E)',
                  }}
                />
              </div>
              <p className="text-sm text-muted-foreground mt-3 font-medium">
                {globalProgress}% de la construction terminée
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {updates.length} mise{updates.length > 1 ? 's' : ''} à jour · Dernière le{' '}
                {new Date(updates[0].created).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </CardContent>
          </Card>

          {/* ── C1) Before / After slider (first vs. last photo) ── */}
          {allPhotosFlat.length >= 2 && (
            <div>
              <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                <Camera size={20} className="text-[#C8A96E]" />
                Comparaison Avant / Après
              </h2>
              <Card className="shadow-sm overflow-hidden">
                <CardContent className="p-4">
                  <BeforeAfterSlider
                    beforeSrc={allPhotosFlat[allPhotosFlat.length - 1].url}
                    afterSrc={allPhotosFlat[0].url}
                    beforeLabel="Début"
                    afterLabel="Maintenant"
                  />
                  <p className="text-xs text-muted-foreground mt-2 text-center">
                    Faites glisser le curseur pour comparer les photos du début et de maintenant
                  </p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ── C2) Photo gallery grid by phase ── */}
          {Object.keys(photosByPhase).length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                <Camera size={20} className="text-[#C8A96E]" />
                Galerie photos
              </h2>
              <div className="space-y-6">
                {PHASE_ORDER.filter(phase => photosByPhase[phase]).map(phase => (
                  <div key={phase}>
                    <div className="flex items-center gap-2 mb-3">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${phaseColors[phase]}`}>
                        {phase}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {photosByPhase[phase].length} photo{photosByPhase[phase].length > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                      {photosByPhase[phase].map((photo, i) => (
                        <button
                          key={i}
                          onClick={() => openLightbox(photosByPhase[phase], i)}
                          className="relative group overflow-hidden rounded-lg border border-border shadow-sm"
                          style={{ aspectRatio: '4/3' }}
                        >
                          <img
                            src={photo.url}
                            alt={`${phase} photo ${i + 1}`}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            loading="lazy"
                            style={{ width: '100%', height: '100%' }}
                          />
                          {photo.isNew && (
                            <span className="absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#C8A96E] text-white shadow leading-none">
                              Nouveau
                            </span>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Maximize2 className="text-white drop-shadow" size={22} />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── D) Update cards timeline ── */}
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-6">Journal de bord</h2>
            <div className="relative border-l-2 border-border ml-4 md:ml-6 pl-6 space-y-10">
              {updates.map((update) => {
                const photoCount = update.photos?.length || 0;
                return (
                  <div key={update.id} className="relative">
                    {/* Timeline dot */}
                    <div className={`absolute -left-[35px] top-0 w-6 h-6 rounded-full flex items-center justify-center ring-4 ring-background shadow-sm ${
                      update.phase ? (phaseDotColors[update.phase] || 'bg-[#8B1A1A]') : 'bg-[#8B1A1A]'
                    }`}>
                      <Hammer size={12} className="text-white" />
                    </div>

                    <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
                      {/* Card header */}
                      <div className="p-5 border-b border-border/50">
                        <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                          <div className="flex flex-wrap items-center gap-2">
                            {update.phase && (
                              <Badge className={`text-xs border hover:opacity-100 font-semibold uppercase tracking-wide ${phaseColors[update.phase] || 'bg-muted text-foreground'}`}>
                                {update.phase}
                              </Badge>
                            )}
                            {photoCount > 0 && (
                              <Badge variant="secondary" className="text-xs gap-1">
                                <Camera size={10} />
                                {photoCount} photo{photoCount > 1 ? 's' : ''}
                              </Badge>
                            )}
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {new Date(update.created).toLocaleDateString('fr-FR', {
                              day: 'numeric', month: 'long', year: 'numeric'
                            })}
                          </span>
                        </div>

                        {update.titre && (
                          <h3 className="font-bold text-lg text-foreground mb-1">{update.titre}</h3>
                        )}

                        {update.description && (
                          <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">{update.description}</p>
                        )}

                        {update.auteur && (
                          <p className="text-xs text-muted-foreground mt-2">
                            Publié par <span className="font-medium">{update.auteur}</span>
                          </p>
                        )}

                        {/* Per-update progress bar */}
                        {(update.pourcentage_avancement != null || update.avancement != null) && (
                          <div className="mt-4">
                            <div className="flex justify-between text-xs font-medium mb-1.5">
                              <span className="text-muted-foreground">Avancement de la phase</span>
                              <span className="text-[#8B1A1A] font-bold">
                                {update.avancement ?? update.pourcentage_avancement}%
                              </span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-2">
                              <div
                                className="bg-[#8B1A1A] h-2 rounded-full transition-all duration-700"
                                style={{ width: `${update.avancement ?? update.pourcentage_avancement}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Photo grid in card */}
                      {photoCount > 0 && (
                        <div className="p-4 bg-muted/20">
                          <div className="grid grid-cols-3 gap-2">
                            {update.photos.map((fn, i) => {
                              const url = pb.files.getUrl(update, fn);
                              const thumbUrl = pb.files.getUrl(update, fn, { thumb: '300x200' });
                              // Compute flat index for this photo in phase gallery
                              const phasePhotos = photosByPhase[update.phase] || [];
                              const phaseIndex = phasePhotos.findIndex(p => p.url === url);
                              return (
                                <button
                                  key={i}
                                  onClick={() => openLightbox(
                                    phasePhotos.length > 0 ? phasePhotos : [{ url, phase: update.phase, date: update.created }],
                                    phaseIndex >= 0 ? phaseIndex : 0
                                  )}
                                  className="relative group overflow-hidden rounded-lg border border-border"
                                  style={{ aspectRatio: '4/3' }}
                                >
                                  <img
                                    src={thumbUrl}
                                    alt={`Photo ${i + 1}`}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    loading="lazy"
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Maximize2 className="text-white" size={16} />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Message CPI */}
                      {update.message_cpi && (
                        <div className="p-4 bg-[#8B1A1A]/5 border-t border-[#8B1A1A]/10 flex gap-3">
                          <MessageSquare className="text-[#8B1A1A] shrink-0 mt-0.5" size={16} />
                          <p className="text-sm text-[#8B1A1A] font-medium italic leading-relaxed">
                            "{update.message_cpi}"
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <Lightbox
          photos={lightbox.photos}
          initialIndex={lightbox.index}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
};

export default ClientSuiviPage;
