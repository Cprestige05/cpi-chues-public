import { useState, useEffect, useCallback } from 'react';
import { FileSignature, FileText, ExternalLink, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { SignatureCanvas } from '@/components/SignatureCanvas.jsx';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function dataURLtoBlob(dataURL) {
  const [header, data] = dataURL.split(',');
  const mime = header.match(/:(.*?);/)[1];
  const binary = atob(data);
  const array = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    array[i] = binary.charCodeAt(i);
  }
  return new Blob([array], { type: mime });
}

// ---------------------------------------------------------------------------
// States
// ---------------------------------------------------------------------------
const STATE = {
  LOADING: 'loading',
  NO_REQUEST: 'no_request',
  PENDING: 'pending',
  SAVED: 'saved',
  ERROR: 'error',
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function ClientSignaturePage() {
  const [state, setState] = useState(STATE.LOADING);
  const [signatureRequest, setSignatureRequest] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const currentUser = pb.authStore.model;

  const fetchRequest = useCallback(async () => {
    if (!currentUser?.id) {
      setState(STATE.NO_REQUEST);
      return;
    }
    setState(STATE.LOADING);
    try {
      const record = await pb
        .collection('signature_requests')
        .getFirstListItem(`userId = "${currentUser.id}" && status = "En attente"`, {
          $autoCancel: false,
        });
      setSignatureRequest(record);
      setState(STATE.PENDING);
    } catch (err) {
      if (err?.status === 404) {
        setState(STATE.NO_REQUEST);
      } else {
        setErrorMsg(err?.message || 'Erreur de chargement');
        setState(STATE.ERROR);
      }
    }
  }, [currentUser?.id]);

  useEffect(() => {
    fetchRequest();
  }, [fetchRequest]);

  const handleSaveSignature = async (dataURL) => {
    if (!signatureRequest) return;

    const blob = dataURLtoBlob(dataURL);
    const file = new File([blob], `signature_${signatureRequest.id}.png`, { type: 'image/png' });

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('signatureImage', file);
      formData.append('status', 'Signé');
      formData.append('signedAt', new Date().toISOString());

      await pb.collection('signature_requests').update(signatureRequest.id, formData);

      // Create confirmation notification
      try {
        await pb.collection('notifications').create({
          userId: currentUser.id,
          type: 'signature_confirmed',
          message: `Votre signature pour "${signatureRequest.documentName}" a été enregistrée.`,
          read: false,
          relatedId: signatureRequest.id,
        });
      } catch {
        // notifications collection may not exist — non-blocking
      }

      toast.success('Signature enregistrée avec succès');
      setState(STATE.SAVED);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de l'enregistrement de la signature");
    } finally {
      setSaving(false);
    }
  };

  const documentUrl = signatureRequest?.documentFile
    ? pb.getFileUrl(signatureRequest, signatureRequest.documentFile)
    : null;

  // ---- Render states ----

  if (state === STATE.LOADING) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 text-[#1400FF] animate-spin" />
      </div>
    );
  }

  if (state === STATE.ERROR) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Erreur</h2>
          <p className="text-gray-500 text-sm">{errorMsg}</p>
          <button
            onClick={fetchRequest}
            className="mt-4 px-5 py-2 bg-[#1400FF] text-white rounded-lg text-sm hover:bg-[#a02020] transition-colors"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  if (state === STATE.NO_REQUEST) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <FileSignature className="w-8 h-8 text-gray-300" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Aucun document à signer</h2>
          <p className="text-gray-500 text-sm">
            Vous n&apos;avez pas de demande de signature en attente pour le moment. Notre équipe vous contactera lorsqu&apos;un document sera prêt.
          </p>
          <p className="mt-4 text-xs text-gray-400">
            Besoin d&apos;aide ?{' '}
            <a href="mailto:contact@cpi-immobilier.com" className="text-[#1400FF] hover:underline">
              contact@cpi-immobilier.com
            </a>
          </p>
        </div>
      </div>
    );
  }

  if (state === STATE.SAVED) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Document signé !</h2>
          <p className="text-gray-500 mb-1">
            Votre signature pour{' '}
            <span className="font-medium text-gray-700">{signatureRequest?.documentName}</span>{' '}
            a bien été enregistrée.
          </p>
          <p className="text-gray-400 text-sm">
            Signé le {new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <div className="mt-6 p-4 bg-[#F6F8FD] border border-[#D38918]/30 rounded-xl text-sm text-gray-600">
            Notre équipe a été notifiée. Vous pouvez retrouver l&apos;avancement de votre dossier dans votre tableau de bord.
          </div>
        </div>
      </div>
    );
  }

  // STATE.PENDING
  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#1400FF] flex items-center justify-center">
            <FileSignature className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Signature électronique</h1>
            <p className="text-sm text-gray-500">CPI Immobilier</p>
          </div>
        </div>

        {/* Document card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6 text-[#1400FF]" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold text-gray-800 mb-0.5 truncate">
                {signatureRequest.documentName}
              </h2>
              <p className="text-sm text-gray-500">Document à signer — CPI Immobilier</p>
              {signatureRequest.notes && (
                <p className="mt-2 text-sm text-gray-500 italic">{signatureRequest.notes}</p>
              )}
            </div>
          </div>

          {documentUrl && (
            <a
              href={documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex items-center gap-2 text-sm text-[#1400FF] hover:underline font-medium"
            >
              <ExternalLink className="w-4 h-4" />
              Consulter le document PDF
            </a>
          )}
        </div>

        {/* Signature section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-semibold text-gray-800 mb-1">Votre signature</h3>
          <p className="text-sm text-gray-500 mb-5">
            Veuillez lire le document ci-dessus avant de signer. En signant, vous acceptez le contenu du document.
          </p>

          {saving ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-[#1400FF] animate-spin" />
              <span className="ml-3 text-gray-500 text-sm">Enregistrement en cours...</span>
            </div>
          ) : (
            <SignatureCanvas
              onSave={handleSaveSignature}
              onClear={() => {}}
            />
          )}
        </div>

        {/* Legal notice */}
        <p className="text-xs text-gray-400 text-center mt-6 leading-relaxed">
          En validant votre signature, vous reconnaissez avoir lu et accepté le document.<br />
          Cette signature électronique a valeur légale conformément à la réglementation en vigueur.
        </p>
      </div>
    </div>
  );
}
