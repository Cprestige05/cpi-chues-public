import { useState, useEffect, useRef, useCallback } from 'react';
import { FileSignature, Plus, Eye, Trash2, Clock, CheckCircle, XCircle, Search, X, Upload, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';

// ---------------------------------------------------------------------------
// SignatureCanvas sub-component (exported for client view)
// ---------------------------------------------------------------------------
export const SignatureCanvas = ({ onSave, onClear }) => {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const lastPos = useRef(null);

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if (e.touches) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e) => {
    e.preventDefault();
    drawing.current = true;
    const pos = getPos(e, canvasRef.current);
    lastPos.current = pos;
  };

  const draw = (e) => {
    e.preventDefault();
    if (!drawing.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    lastPos.current = pos;
  };

  const endDraw = (e) => {
    e.preventDefault();
    drawing.current = false;
    lastPos.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onClear?.();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    const dataURL = canvas.toDataURL('image/png');
    onSave?.(dataURL);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="border-2 border-dashed border-gray-300 rounded-xl overflow-hidden bg-white">
        <canvas
          ref={canvasRef}
          width={500}
          height={200}
          className="w-full touch-none cursor-crosshair"
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={endDraw}
        />
      </div>
      <p className="text-xs text-gray-400 text-center">Signez dans le cadre ci-dessus avec votre souris ou doigt</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleClear}
          className="flex-1 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Effacer
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="flex-1 py-2 bg-[#8B1A1A] text-white rounded-lg text-sm hover:bg-[#a02020] transition-colors"
        >
          Valider la signature
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Status config
// ---------------------------------------------------------------------------
const STATUS_CONFIG = {
  'En attente': { color: 'bg-amber-100 text-amber-700', icon: Clock },
  Signé: { color: 'bg-green-100 text-green-700', icon: CheckCircle },
  Refusé: { color: 'bg-red-100 text-red-700', icon: XCircle },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { color: 'bg-gray-100 text-gray-600', icon: Clock };
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}

// ---------------------------------------------------------------------------
// New Demand Modal
// ---------------------------------------------------------------------------
function NewDemandModal({ onClose, onCreated }) {
  const [registrations, setRegistrations] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedReg, setSelectedReg] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const ELIGIBLE_STATUSES = ['Contrat signé — documents déposés', 'Accord CBAO'];

  useEffect(() => {
    const fetchRegs = async () => {
      try {
        const results = await pb.collection('registrations').getFullList({
          filter: `status = "Contrat signé — documents déposés" || status = "Accord CBAO"`,
          expand: 'userId',
          $autoCancel: false,
        });
        setRegistrations(results);
      } catch {
        // collection may not exist or no results
        setRegistrations([]);
      }
    };
    fetchRegs();
  }, []);

  const filtered = registrations.filter((r) => {
    const name = (r.clientName || r.expand?.userId?.name || '').toLowerCase();
    const email = (r.clientEmail || r.expand?.userId?.email || '').toLowerCase();
    return name.includes(search.toLowerCase()) || email.includes(search.toLowerCase());
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReg) { toast.error('Sélectionnez un dossier'); return; }
    if (!file) { toast.error('Veuillez joindre un document PDF'); return; }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('registrationId', selectedReg.id);
      formData.append('clientName', selectedReg.clientName || selectedReg.expand?.userId?.name || '');
      formData.append('clientEmail', selectedReg.clientEmail || selectedReg.expand?.userId?.email || '');
      formData.append('userId', selectedReg.userId || selectedReg.expand?.userId?.id || '');
      formData.append('documentName', file.name);
      formData.append('documentFile', file);
      formData.append('status', 'En attente');
      formData.append('notes', notes);

      const record = await pb.collection('signature_requests').create(formData);

      // Create notification for client
      try {
        await pb.collection('notifications').create({
          userId: selectedReg.userId || selectedReg.expand?.userId?.id || '',
          type: 'signature',
          message: `Vous avez un document à signer : ${file.name}`,
          read: false,
          relatedId: record.id,
        });
      } catch {
        // notifications collection may not exist
      }

      toast.success('Demande de signature créée');
      onCreated(record);
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de la création de la demande");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Nouvelle demande de signature</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Registration select */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Dossier client <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div
                className="flex items-center gap-2 border border-gray-300 rounded-lg px-3 py-2.5 cursor-pointer hover:border-[#8B1A1A]/50 focus-within:ring-2 focus-within:ring-[#8B1A1A]/30"
                onClick={() => setShowDropdown((v) => !v)}
              >
                <Search className="w-4 h-4 text-gray-400 shrink-0" />
                <input
                  type="text"
                  value={selectedReg ? (selectedReg.clientName || selectedReg.expand?.userId?.name || '') : search}
                  onChange={(e) => { setSearch(e.target.value); setSelectedReg(null); setShowDropdown(true); }}
                  placeholder="Rechercher un client..."
                  className="flex-1 outline-none text-sm"
                  onFocus={() => setShowDropdown(true)}
                />
                <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
              </div>
              {showDropdown && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto">
                  {filtered.length === 0 ? (
                    <p className="text-sm text-gray-400 text-center py-4">Aucun dossier éligible trouvé</p>
                  ) : (
                    filtered.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => { setSelectedReg(r); setShowDropdown(false); setSearch(''); }}
                        className="w-full text-left px-4 py-2.5 hover:bg-gray-50 border-b border-gray-50 last:border-0"
                      >
                        <p className="text-sm font-medium text-gray-800">
                          {r.clientName || r.expand?.userId?.name || 'Client'}
                        </p>
                        <p className="text-xs text-gray-400">
                          {r.clientEmail || r.expand?.userId?.email || ''} — {r.status}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {/* PDF Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Document PDF <span className="text-red-500">*</span>
            </label>
            <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-[#8B1A1A]/40 hover:bg-gray-50 transition-colors">
              {file ? (
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-700">{file.name}</p>
                  <p className="text-xs text-gray-400 mt-1">{(file.size / 1024 / 1024).toFixed(2)} Mo</p>
                </div>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-gray-300 mb-2" />
                  <p className="text-sm text-gray-400">Cliquez pour choisir un PDF</p>
                </>
              )}
              <input
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Notes (optionnel)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Instructions pour le client..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-[#8B1A1A] text-white rounded-lg text-sm hover:bg-[#a02020] disabled:opacity-60 transition-colors font-medium"
            >
              {loading ? 'Envoi...' : 'Envoyer la demande'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Signature Image Modal
// ---------------------------------------------------------------------------
function SignatureViewModal({ request, onClose }) {
  const url = request.signatureImage
    ? pb.getFileUrl(request, request.signatureImage)
    : null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Signature de {request.clientName}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5">
          {url ? (
            <img src={url} alt="Signature" className="w-full border border-gray-200 rounded-xl" />
          ) : (
            <p className="text-gray-400 text-center py-8 text-sm">Aucune signature disponible</p>
          )}
          {request.signedAt && (
            <p className="text-xs text-gray-400 text-center mt-3">
              Signé le {new Date(request.signedAt).toLocaleString('fr-FR')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------
export default function SuperAdminSignaturePage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('Tous');
  const [showModal, setShowModal] = useState(false);
  const [viewRequest, setViewRequest] = useState(null);
  const [collectionMissing, setCollectionMissing] = useState(false);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const items = await pb.collection('signature_requests').getFullList({
        sort: '-created',
        $autoCancel: false,
      });
      setRequests(items);
    } catch (err) {
      if (err?.status === 404 || err?.message?.includes('not found')) {
        setCollectionMissing(true);
      }
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleDelete = async (id) => {
    if (!confirm('Supprimer cette demande ?')) return;
    try {
      await pb.collection('signature_requests').delete(id);
      toast.success('Demande supprimée');
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  const filtered =
    filterStatus === 'Tous' ? requests : requests.filter((r) => r.status === filterStatus);

  const stats = {
    total: requests.length,
    pending: requests.filter((r) => r.status === 'En attente').length,
    signed: requests.filter((r) => r.status === 'Signé').length,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3A0E14] flex items-center justify-center">
              <FileSignature className="w-5 h-5 text-[#C8A96E]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Demandes de signature</h1>
              <p className="text-sm text-gray-500">Gestion des signatures électroniques de contrats</p>
            </div>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-[#8B1A1A] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#a02020] transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Nouvelle demande
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total', value: stats.total, color: 'bg-white border-gray-100' },
            { label: 'En attente', value: stats.pending, color: 'bg-amber-50 border-amber-100' },
            { label: 'Signés', value: stats.signed, color: 'bg-green-50 border-green-100' },
          ].map((s) => (
            <div key={s.label} className={`${s.color} border rounded-2xl p-5 text-center shadow-sm`}>
              <p className="text-3xl font-bold text-gray-900">{s.value}</p>
              <p className="text-sm text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Missing collection warning */}
        {collectionMissing && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 mb-6 text-sm text-amber-700">
            La collection <code className="font-mono">signature_requests</code> n&apos;existe pas encore dans PocketBase. Créez-la pour activer cette fonctionnalité.
          </div>
        )}

        {/* Filter */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {['Tous', 'En attente', 'Signé', 'Refusé'].map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${
                filterStatus === s
                  ? 'bg-[#8B1A1A] text-white border-[#8B1A1A]'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-[#8B1A1A]/40'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 rounded-full border-4 border-[#8B1A1A] border-t-transparent animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20">
              <FileSignature className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 text-sm">Aucune demande de signature</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {['Client', 'Document', 'Statut', 'Date demande', 'Date signature', 'Actions'].map((h) => (
                      <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-5 py-3.5">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((req) => (
                    <tr key={req.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-800">{req.clientName}</p>
                        <p className="text-xs text-gray-400">{req.clientEmail}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-gray-700 max-w-[180px] truncate">{req.documentName}</p>
                        {req.notes && (
                          <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[180px]">{req.notes}</p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="px-5 py-4 text-gray-500 whitespace-nowrap">
                        {req.created
                          ? new Date(req.created).toLocaleDateString('fr-FR')
                          : '—'}
                      </td>
                      <td className="px-5 py-4 text-gray-500 whitespace-nowrap">
                        {req.signedAt
                          ? new Date(req.signedAt).toLocaleDateString('fr-FR')
                          : '—'}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {req.status === 'Signé' && (
                            <button
                              onClick={() => setViewRequest(req)}
                              className="p-1.5 rounded-lg text-[#8B1A1A] hover:bg-[#8B1A1A]/10 transition-colors"
                              title="Voir la signature"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(req.id)}
                            className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showModal && (
        <NewDemandModal
          onClose={() => setShowModal(false)}
          onCreated={(rec) => setRequests((prev) => [rec, ...prev])}
        />
      )}
      {viewRequest && (
        <SignatureViewModal request={viewRequest} onClose={() => setViewRequest(null)} />
      )}
    </div>
  );
}
