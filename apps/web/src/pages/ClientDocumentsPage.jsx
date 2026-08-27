
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useOutletContext } from 'react-router-dom';
import pb from '@/lib/pocketbaseClient.js';
import apiServerClient from '@/lib/apiServerClient.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import {
  FileText, Download, AlertCircle, RefreshCw,
  Upload, CheckCircle, XCircle, Loader2,
  CloudUpload, Eye, Clock, PenLine,
  AlertTriangle, CalendarClock,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import compressImage from '@/lib/compressImage.js';
import ESignatureModal from '@/components/ESignatureModal.jsx';

// ─── Config ───────────────────────────────────────────────────────────────────
const CBAO_DOC_TYPES = [
  { key: 'cni',              label: 'CNI ou passeport',              accept: '.pdf,.jpg,.jpeg,.png', description: 'PDF, JPG ou PNG', categorie: 'Identité',    required: true  },
  { key: 'domicile',         label: 'Justificatif de domicile',      accept: '.pdf,.jpg,.jpeg,.png', description: 'PDF, JPG ou PNG', categorie: 'Domicile',    required: true  },
  { key: 'bulletin',         label: 'Bulletin de salaire',           accept: '.pdf',                 description: 'PDF uniquement',  categorie: 'Revenus',     required: true  },
  { key: 'attestation',      label: 'Accréditif CHUES',              accept: '.pdf,.jpg,.jpeg,.png', description: 'PDF, JPG ou PNG', categorie: 'CHUES',       required: true  },
  { key: 'inscription_docs', label: 'Documents d\'inscription',      accept: '.pdf,.jpg,.jpeg,.png', description: 'PDF, JPG ou PNG', categorie: 'Inscription', required: false },
];
const CBAO_KEYS = CBAO_DOC_TYPES.map(d => d.key);

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fileToBase64 = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload  = () => resolve(reader.result.split(',')[1]);
  reader.onerror = reject;
});

/**
 * Returns expiration status for a document.
 * @returns 'expired' | 'expiring' | null
 */
const getExpirationStatus = (doc) => {
  if (!doc?.date_expiration) return null;
  const exp = new Date(doc.date_expiration);
  if (isNaN(exp)) return null;
  const now = new Date();
  const diffMs   = exp - now;
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (diffDays < 0)  return 'expired';
  if (diffDays <= 30) return 'expiring';
  return null;
};

const ExpirationBadge = ({ doc }) => {
  const status = getExpirationStatus(doc);
  if (!status) return null;
  if (status === 'expired')
    return (
      <Badge className="bg-red-100 text-red-700 border-red-200 gap-1 shrink-0 text-xs">
        <CalendarClock size={10} /> Expiré
      </Badge>
    );
  return (
    <Badge className="bg-orange-100 text-orange-700 border-orange-200 gap-1 shrink-0 text-xs">
      <AlertTriangle size={10} /> Expire bientôt
    </Badge>
  );
};

// ─── Status badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ statut }) => {
  if (statut === 'valide')
    return <Badge className="bg-green-100 text-green-700 border-green-200 gap-1 shrink-0"><CheckCircle size={11} /> Validé</Badge>;
  if (statut === 'rejete')
    return <Badge className="bg-red-100 text-red-700 border-red-200 gap-1 shrink-0"><XCircle size={11} /> Rejeté</Badge>;
  return <Badge className="bg-orange-100 text-orange-700 border-orange-200 gap-1 shrink-0"><Clock size={11} /> En attente</Badge>;
};

// ─── Individual doc slot ──────────────────────────────────────────────────────
const DocSlot = ({ docType, existing, registrationId, userId, onUploaded, onSign }) => {
  const [pendingFile, setPendingFile]   = useState(null);
  const [uploading, setUploading]       = useState(false);
  const [replacing, setReplacing]       = useState(false);
  const inputRef = useRef(null);

  // Reset pending when existing changes (new doc saved)
  useEffect(() => {
    if (existing) { setPendingFile(null); setReplacing(false); }
  }, [existing?.id]);

  const processFile = async (file) => {
    if (!file) return;
    const accepted = docType.accept.split(',').map(t => t.trim());
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    const valid = accepted.some(t => file.type.match(t.replace('*', '.*')) || ext === t);
    if (!valid) { toast.error(`Format non supporté. Acceptés : ${docType.accept}`); return; }
    const compressed = await compressImage(file);
    setPendingFile(compressed);
  };

  const handleInputChange = (e) => { processFile(e.target.files?.[0]); e.target.value = ''; };

  const handleDrop = (e) => {
    e.preventDefault();
    processFile(e.dataTransfer.files?.[0]);
  };

  const handleUpload = async () => {
    if (!pendingFile) return;

    // Guard — registration must be available
    if (!registrationId || !userId) {
      toast.error('Dossier non chargé. Veuillez patienter quelques secondes et réessayer.');
      return;
    }

    setUploading(true);
    try {
      const fileBase64 = await fileToBase64(pendingFile);
      const response = await apiServerClient.fetch('/documents/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': 'CPI.SecretKey.2026' },
        body: JSON.stringify({
          fileBase64,
          fileName:      pendingFile.name,
          mimeType:      pendingFile.type,
          nom:           docType.label,
          type:          docType.key,
          client_id:     userId,
          registration_id: registrationId,
          statut:        'en_attente',
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `Erreur serveur ${response.status}`);
      }
      toast.success(`"${docType.label}" envoyé avec succès !`);
      setPendingFile(null);
      onUploaded();
    } catch (err) {
      toast.error(`Erreur d'envoi : ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const getFileUrl = (record, filename) => pb.files.getUrl(record, filename);

  const needsSignature = existing && (
    existing.statut === 'à signer' || existing.requires_signature
  ) && existing.statut !== 'signé';

  // Already submitted and not being replaced
  if (existing && !replacing) {
    const bg =
      existing.statut === 'valide'  ? 'border-green-200 bg-green-50' :
      existing.statut === 'rejete'  ? 'border-red-200 bg-red-50' :
                                      'border-orange-200 bg-orange-50';
    return (
      <div className={`rounded-xl border p-4 ${bg} transition-all`}>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-white rounded-lg shadow-sm shrink-0">
              <FileText size={20} className="text-[#1400FF]" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-sm text-foreground">{docType.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Envoyé le {new Date(existing.created).toLocaleDateString('fr-FR')}
              </p>
              {existing.statut === 'rejete' && existing.motif_rejet && (
                <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                  <XCircle size={11} /> Motif : {existing.motif_rejet}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <ExpirationBadge doc={existing} />
            <StatusBadge statut={existing.statut} />
            <Button variant="outline" size="sm" asChild className="h-8 text-xs bg-white">
              <a href={getFileUrl(existing, existing.file)} target="_blank" rel="noreferrer">
                <Eye size={12} className="mr-1" /> Voir
              </a>
            </Button>
            {needsSignature && (
              <Button
                size="sm"
                className="h-8 text-xs bg-[#1400FF] hover:bg-[#a02020] gap-1"
                onClick={() => onSign(existing)}
              >
                <PenLine size={12} /> Signer
              </Button>
            )}
            {existing.statut !== 'valide' && (
              <Button variant="outline" size="sm" className="h-8 text-xs bg-white" onClick={() => setReplacing(true)}>
                <RefreshCw size={12} className="mr-1" /> Remplacer
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Upload zone
  return (
    <div className="rounded-xl border-2 border-dashed border-border bg-muted/20 p-4 hover:border-[#1400FF]/40 hover:bg-muted/30 transition-all">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="font-semibold text-sm text-foreground">{docType.label}</span>
        <span className="text-xs text-muted-foreground">— {docType.description}</span>
        {replacing && (
          <Badge className="bg-orange-100 text-orange-700 border-orange-200 text-xs ml-auto">Remplacement</Badge>
        )}
      </div>

      {pendingFile ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-[#1400FF]/20">
            <FileText size={20} className="text-[#1400FF] shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{pendingFile.name}</p>
              <p className="text-xs text-muted-foreground">{(pendingFile.size / 1024 / 1024).toFixed(2)} Mo</p>
            </div>
            <button onClick={() => setPendingFile(null)} className="text-muted-foreground hover:text-destructive p-1">
              <XCircle size={16} />
            </button>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleUpload}
              disabled={uploading || !registrationId}
              className="flex-1 gap-2 bg-[#1400FF] hover:bg-[#a02020] h-9 text-sm"
            >
              {uploading
                ? <><Loader2 size={14} className="animate-spin" /> Envoi en cours...</>
                : <><Upload size={14} /> Confirmer l&apos;envoi</>}
            </Button>
            <Button variant="outline" onClick={() => { setPendingFile(null); setReplacing(false); }} disabled={uploading} className="h-9">
              Annuler
            </Button>
          </div>
          {!registrationId && (
            <p className="text-xs text-amber-600 flex items-center gap-1">
              <Loader2 size={11} className="animate-spin" /> Chargement du dossier...
            </p>
          )}
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          aria-label={`Téléverser : ${docType.description || docType.label || 'document'}`}
          className="flex flex-col items-center justify-center gap-2 py-6 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
        >
          <CloudUpload size={32} className="text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground text-center">
            <span className="text-[#1400FF] font-semibold">Cliquez</span> ou glissez votre fichier ici
          </p>
          <p className="text-xs text-muted-foreground/70">{docType.description}</p>
        </div>
      )}

      <input ref={inputRef} type="file" accept={docType.accept} className="hidden" onChange={handleInputChange} />
    </div>
  );
};

// ─── Smart Checklist ──────────────────────────────────────────────────────────
const DocumentChecklist = ({ docTypes, getDocByType }) => {
  // Group by category
  const grouped = docTypes.reduce((acc, dt) => {
    const cat = dt.categorie || 'Général';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(dt);
    return acc;
  }, {});

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <CheckCircle size={18} className="text-[#1400FF]" />
          État de votre dossier
        </CardTitle>
        <CardDescription>
          Vérifiez que tous les documents requis ont été soumis.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category}>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">{category}</p>
            <div className="space-y-2">
              {items.map(dt => {
                const doc = getDocByType(dt.key);
                const expStatus = getExpirationStatus(doc);

                let icon, textColor, reason;
                if (!doc) {
                  icon      = <XCircle size={15} className="text-red-500 shrink-0" />;
                  textColor = 'text-foreground';
                  reason    = 'Requis pour valider votre dossier';
                } else if (doc.statut === 'valide' && !expStatus) {
                  icon      = <CheckCircle size={15} className="text-green-600 shrink-0" />;
                  textColor = 'text-green-700';
                  reason    = 'Validé';
                } else if (expStatus === 'expired') {
                  icon      = <XCircle size={15} className="text-red-500 shrink-0" />;
                  textColor = 'text-red-700';
                  reason    = 'Document expiré — veuillez le remplacer';
                } else if (expStatus === 'expiring') {
                  icon      = <AlertTriangle size={15} className="text-orange-500 shrink-0" />;
                  textColor = 'text-orange-700';
                  reason    = 'Expire dans moins de 30 jours';
                } else {
                  // Uploaded but pending review (or other statuses)
                  icon      = <Clock size={15} className="text-orange-400 shrink-0" />;
                  textColor = 'text-orange-700';
                  reason    = doc.statut === 'rejete'
                    ? `Rejeté${doc.motif_rejet ? ` — ${doc.motif_rejet}` : ''}`
                    : 'En attente de validation';
                }

                return (
                  <div
                    key={dt.key}
                    className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted/20"
                  >
                    {icon}
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-medium ${textColor}`}>{dt.label}</p>
                      <p className="text-xs text-muted-foreground">{reason}</p>
                    </div>
                    {doc && (
                      <ExpirationBadge doc={doc} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

// ─── Expiration summary banner ────────────────────────────────────────────────
const ExpirationBanner = ({ docs }) => {
  const expired  = docs.filter(d => getExpirationStatus(d) === 'expired');
  const expiring = docs.filter(d => getExpirationStatus(d) === 'expiring');

  if (!expired.length && !expiring.length) return null;

  return (
    <div className="space-y-2">
      {expired.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800">
          <CalendarClock size={20} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">
              {expired.length} document{expired.length > 1 ? 's' : ''} expiré{expired.length > 1 ? 's' : ''}
            </p>
            <p className="text-xs mt-0.5">
              {expired.map(d => d.nom || d.type || 'Document').join(', ')} — Veuillez les remplacer dès que possible.
            </p>
          </div>
        </div>
      )}
      {expiring.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-orange-50 border border-orange-200 text-orange-800">
          <AlertTriangle size={20} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">
              {expiring.length} document{expiring.length > 1 ? 's' : ''} expire{expiring.length > 1 ? 'nt' : ''} bientôt
            </p>
            <p className="text-xs mt-0.5">
              {expiring.map(d => d.nom || d.type || 'Document').join(', ')} — Expiration dans moins de 30 jours.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main page ────────────────────────────────────────────────────────────────
const ClientDocumentsPage = () => {
  const context                     = useOutletContext();
  const { currentUser, isDashboardActive } = useAuth();

  // Registration: use context first, fallback to direct fetch
  const [registration, setRegistration]         = useState(context?.registration || null);
  const [regLoading, setRegLoading]             = useState(!context?.registration);
  const [adminDocs, setAdminDocs]               = useState([]);
  const [cbaoDocs, setCbaoDocs]                 = useState([]);
  const [docsLoading, setDocsLoading]           = useState(true);
  const [error, setError]                       = useState(null);

  // E-Signature modal state
  const [signModalOpen, setSignModalOpen]       = useState(false);
  const [docToSign, setDocToSign]               = useState(null);

  // If context didn't provide a registration, fetch it directly
  useEffect(() => {
    if (context?.registration) {
      setRegistration(context.registration);
      setRegLoading(false);
      return;
    }
    if (!currentUser?.id) { setRegLoading(false); return; }

    setRegLoading(true);
    pb.collection('registrations')
      .getFirstListItem(`userId = "${currentUser.id}"`, { $autoCancel: false })
      .then(reg => {
        setRegistration(reg);
      })
      .catch(() => {
        setRegistration(null);
      })
      .finally(() => setRegLoading(false));
  }, [context?.registration, currentUser?.id]);

  // Also sync when context updates
  useEffect(() => {
    if (context?.registration && context.registration.id !== registration?.id) {
      setRegistration(context.registration);
      setRegLoading(false);
    }
  }, [context?.registration?.id]);

  const fetchDocs = useCallback(async () => {
    if (!registration?.id) { setDocsLoading(false); return; }
    setDocsLoading(true);
    setError(null);
    try {
      const [byReg, byClient] = await Promise.all([
        pb.collection('documents_client').getFullList({
          filter: `registration_id = "${registration.id}"`,
          sort: '-created',
          $autoCancel: false,
        }).catch(() => []),
        pb.collection('documents_client').getFullList({
          filter: `client_id = "${registration.userId}"`,
          sort: '-created',
          $autoCancel: false,
        }).catch(() => []),
      ]);

      setCbaoDocs(byReg.filter(d => CBAO_KEYS.includes(d.type)));
      setAdminDocs(byClient.filter(d => !CBAO_KEYS.includes(d.type)));
    } catch {
      setError('Impossible de charger vos documents. Veuillez réessayer.');
    } finally {
      setDocsLoading(false);
    }
  }, [registration?.id, registration?.userId]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  // Real-time updates from PocketBase
  useEffect(() => {
    if (!registration?.userId) return;
    let unsub;
    pb.collection('documents_client').subscribe('*', (e) => {
      const r = e.record;
      if (r.client_id !== registration.userId && r.registration_id !== registration.id) return;

      if (e.action === 'create') {
        if (CBAO_KEYS.includes(r.type)) {
          setCbaoDocs(prev => [r, ...prev.filter(d => d.type !== r.type)]);
        } else {
          setAdminDocs(prev => [r, ...prev.filter(d => d.id !== r.id)]);
        }
      } else if (e.action === 'update') {
        setCbaoDocs(prev => prev.map(d => d.id === r.id ? r : d));
        setAdminDocs(prev => prev.map(d => d.id === r.id ? r : d));
      } else if (e.action === 'delete') {
        setCbaoDocs(prev => prev.filter(d => d.id !== r.id));
        setAdminDocs(prev => prev.filter(d => d.id !== r.id));
      }
    }).then(u => { unsub = u; }).catch(() => {});

    return () => { if (unsub) unsub(); else pb.collection('documents_client').unsubscribe('*').catch(() => {}); };
  }, [registration?.userId, registration?.id]);

  const getDocByType = (type) => cbaoDocs.find(d => d.type === type);
  const getFileUrl   = (record, filename) => pb.files.getUrl(record, filename);

  const uploadedCount  = CBAO_DOC_TYPES.filter(dt => getDocByType(dt.key)).length;
  const validatedCount = CBAO_DOC_TYPES.filter(dt => getDocByType(dt.key)?.statut === 'valide').length;
  const progressPct    = Math.round((uploadedCount / CBAO_DOC_TYPES.length) * 100);

  // All uploaded docs (CBAO + admin) for expiration checks
  const allUploadedDocs = [...cbaoDocs, ...adminDocs];

  // ── E-Signature handlers ──────────────────────────────────────────────────
  const handleOpenSign = (doc) => {
    setDocToSign(doc);
    setSignModalOpen(true);
  };

  const handleSign = async (signatureDataUrl, isoTimestamp) => {
    if (!docToSign) return;
    try {
      await pb.collection('documents_client').update(docToSign.id, {
        signature_data: signatureDataUrl,
        signe_le:       isoTimestamp,
        statut:         'signé',
      }, { $autoCancel: false });

      // Update local state
      const updated = { ...docToSign, signature_data: signatureDataUrl, signe_le: isoTimestamp, statut: 'signé' };
      setCbaoDocs(prev => prev.map(d => d.id === docToSign.id ? updated : d));
      setAdminDocs(prev => prev.map(d => d.id === docToSign.id ? updated : d));

      toast.success('Document signé avec succès !');
    } catch (err) {
      toast.error(`Erreur lors de la sauvegarde de la signature : ${err.message}`);
    }
  };

  const handleSignModalClose = () => {
    setSignModalOpen(false);
    setDocToSign(null);
  };

  // ── Render states ─────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <AlertCircle className="w-12 h-12 text-destructive mb-4" />
        <h2 className="text-xl font-bold mb-2">Erreur de chargement</h2>
        <p className="text-muted-foreground mb-6">{error}</p>
        <Button onClick={fetchDocs} className="gap-2"><RefreshCw size={16} /> Réessayer</Button>
      </div>
    );
  }

  // Show skeleton while registration itself is loading
  if (regLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  // Client has no dossier yet
  if (!registration) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <FileText size={56} className="text-muted-foreground/30 mb-4" />
        <h2 className="text-xl font-bold text-foreground">Aucun dossier trouvé</h2>
        <p className="text-muted-foreground mt-2 max-w-sm">
          Votre dossier n&apos;a pas encore été créé. Veuillez compléter votre inscription ou contacter l&apos;équipe CPI.
        </p>
      </div>
    );
  }

  // Block access until account is validated
  if (!isDashboardActive) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center max-w-md mx-auto">
        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mb-5">
          <Clock size={30} className="text-amber-500" />
        </div>
        <h2 className="text-xl font-bold text-foreground mb-2">Compte en attente de validation</h2>
        <p className="text-muted-foreground text-sm leading-relaxed mb-6">
          L'accès à vos documents sera disponible dès que votre compte aura été validé par notre équipe (24–48h ouvrables).
          Vous recevrez un email de confirmation.
        </p>
        <a href="https://wa.me/221776649400" target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-[#25D366]">
          Contacter notre équipe
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Helmet><title>Mes Documents | CPI Immobilier</title></Helmet>

      {/* E-Signature modal */}
      <ESignatureModal
        open={signModalOpen}
        onClose={handleSignModalClose}
        onSign={handleSign}
        documentName={docToSign?.nom || docToSign?.type}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Mes Documents</h1>
          <p className="text-muted-foreground mt-1">
            Soumettez et suivez l&apos;ensemble des documents liés à votre dossier.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchDocs} disabled={docsLoading} className="gap-2 shrink-0">
          <RefreshCw size={14} className={docsLoading ? 'animate-spin' : ''} /> Actualiser
        </Button>
      </div>

      {/* ── Feature 10: Expiration summary banner ── */}
      {!docsLoading && <ExpirationBanner docs={allUploadedDocs} />}

      {/* Missing docs alert */}
      {registration.documents_manquants && (
        <div className="bg-destructive/10 border border-destructive/20 p-4 rounded-xl flex items-start gap-3 text-destructive">
          <AlertCircle className="shrink-0 mt-0.5" size={20} />
          <div>
            <h3 className="font-semibold">Documents manquants signalés par CPI</h3>
            <p className="text-sm mt-1">{registration.documents_manquants}</p>
          </div>
        </div>
      )}

      {/* ── Feature 9: Smart document checklist ── */}
      {!docsLoading && (
        <DocumentChecklist docTypes={CBAO_DOC_TYPES} getDocByType={getDocByType} />
      )}

      {/* ── CBAO Documents section ── */}
      <Card className="border-border shadow-sm">
        <CardHeader>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Upload size={20} className="text-[#1400FF]" />
                Documents bancaires requis
              </CardTitle>
              <CardDescription className="mt-1">
                Cliquez dans chaque case pour uploader le document correspondant. L&apos;envoi est immédiat.
              </CardDescription>
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-bold text-foreground">{uploadedCount}/{CBAO_DOC_TYPES.length} envoyés</p>
              {validatedCount > 0 && <p className="text-xs text-green-600">{validatedCount} validé(s)</p>}
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1400FF] rounded-full transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {docsLoading ? (
            Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
          ) : (
            CBAO_DOC_TYPES.map(docType => (
              <DocSlot
                key={docType.key}
                docType={docType}
                existing={getDocByType(docType.key)}
                registrationId={registration.id}
                userId={registration.userId}
                onUploaded={fetchDocs}
                onSign={handleOpenSign}
              />
            ))
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Documents d'inscription */}
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle>Documents d&apos;inscription</CardTitle>
            <CardDescription>Fichiers soumis lors de votre inscription</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {docsLoading ? (
              Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)
            ) : (
              <>
                {registration.idDocument && (
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#1400FF]/10 rounded-lg">
                        <FileText size={18} className="text-[#1400FF]" />
                      </div>
                      <span className="font-medium text-sm">Pièce d&apos;identité</span>
                    </div>
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs">
                      <a href={getFileUrl(registration, registration.idDocument)} target="_blank" rel="noreferrer">
                        <Eye size={12} className="mr-1" /> Voir
                      </a>
                    </Button>
                  </div>
                )}
                {registration.salarySlip && (
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-[#1400FF]/10 rounded-lg">
                        <FileText size={18} className="text-[#1400FF]" />
                      </div>
                      <span className="font-medium text-sm">Bulletin de salaire</span>
                    </div>
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs">
                      <a href={getFileUrl(registration, registration.salarySlip)} target="_blank" rel="noreferrer">
                        <Eye size={12} className="mr-1" /> Voir
                      </a>
                    </Button>
                  </div>
                )}
                {!registration.idDocument && !registration.salarySlip && (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    Aucun document d&apos;inscription.
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Documents administratifs (envoyés par CPI) */}
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle>Documents administratifs</CardTitle>
            <CardDescription>Contrats, conventions et courriers envoyés par CPI</CardDescription>
          </CardHeader>
          <CardContent>
            {docsLoading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg mb-3" />)
            ) : adminDocs.length > 0 ? (
              <div className="space-y-3">
                {adminDocs.map(doc => {
                  const needsSig = (doc.statut === 'à signer' || doc.requires_signature) && doc.statut !== 'signé';
                  return (
                    <div key={doc.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border border-border gap-3 flex-wrap">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 bg-[#D38918]/15 rounded-lg shrink-0">
                          <FileText size={18} className="text-[#D38918]" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{doc.nom || doc.fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            Ajouté le {new Date(doc.created).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {/* Feature 10: expiration badge on admin docs */}
                        <ExpirationBadge doc={doc} />
                        <Button variant="outline" size="sm" asChild className="h-8 text-xs">
                          <a href={getFileUrl(doc, doc.file)} target="_blank" rel="noreferrer">
                            <Download size={12} className="mr-1" /> Télécharger
                          </a>
                        </Button>
                        {/* Feature 8: sign button on admin docs */}
                        {needsSig && (
                          <Button
                            size="sm"
                            className="h-8 text-xs bg-[#1400FF] hover:bg-[#a02020] gap-1"
                            onClick={() => handleOpenSign(doc)}
                          >
                            <PenLine size={12} /> Signer
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed border-border">
                <FileText size={40} className="text-muted-foreground/30 mx-auto mb-3" />
                <p className="font-medium text-sm">Aucun document</p>
                <p className="text-xs text-muted-foreground mt-1">Vos documents administratifs apparaîtront ici.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ClientDocumentsPage;
