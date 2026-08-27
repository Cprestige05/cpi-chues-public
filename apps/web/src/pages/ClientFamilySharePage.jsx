import { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet";
import {
  Users,
  UserPlus,
  Link as LinkIcon,
  Copy,
  Trash2,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldCheck,
  Eye,
  AlertTriangle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import pb from "../lib/pocketbaseClient";

/* ─── constants ─────────────────────────────────────────────── */
const MAX_SHARES = 3;

const STATUS_CONFIG = {
  "En attente": {
    icon: Clock,
    className: "bg-yellow-100 text-yellow-700",
    label: "En attente",
  },
  Accepté: {
    icon: CheckCircle2,
    className: "bg-green-100 text-green-700",
    label: "Accepté",
  },
  Révoqué: {
    icon: XCircle,
    className: "bg-gray-100 text-gray-500",
    label: "Révoqué",
  },
};

function generateToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(18)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/* ─── sub-components ────────────────────────────────────────── */
function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG["En attente"];
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${config.className}`}>
      <Icon className="w-3 h-3" />
      {config.label}
    </span>
  );
}

function ShareCard({ share, onRevoke }) {
  const shareLink = `https://cpi-chues.com/shared-dossier?token=${share.inviteToken}`;

  const copyLink = () => {
    navigator.clipboard.writeText(shareLink).then(() => toast.success("Lien copié !"));
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#1400FF]/10 flex items-center justify-center flex-shrink-0">
            <Users className="w-5 h-5 text-[#1400FF]" />
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">{share.sharedWithName || "—"}</p>
            <p className="text-xs text-gray-500">{share.sharedWithEmail}</p>
          </div>
        </div>
        <StatusBadge status={share.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${
          share.permissions === "complète"
            ? "bg-[#1400FF]/10 text-[#1400FF]"
            : "bg-blue-50 text-blue-700"
        }`}>
          {share.permissions === "complète" ? (
            <><ShieldCheck className="w-3 h-3" /> Accès complet</>
          ) : (
            <><Eye className="w-3 h-3" /> Lecture seule</>
          )}
        </span>
      </div>

      {share.status !== "Révoqué" && (
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-400 font-mono truncate">{shareLink}</p>
          </div>
          <button
            onClick={copyLink}
            className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 flex-shrink-0"
          >
            <Copy className="w-3 h-3" /> Copier
          </button>
          <button
            onClick={() => onRevoke(share.id)}
            className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex-shrink-0"
          >
            <Trash2 className="w-3 h-3" /> Révoquer
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── main page ─────────────────────────────────────────────── */
export default function ClientFamilySharePage() {
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [form, setForm] = useState({
    email: "",
    name: "",
    permissions: "lecture",
  });

  const currentUser = pb.authStore.model;

  const fetchShares = useCallback(async () => {
    if (!currentUser?.id) return;
    setLoading(true);
    try {
      const records = await pb.collection("family_access").getFullList({
        filter: `userId = "${currentUser.id}"`,
        sort: "-created",
      });
      setShares(records);
    } catch {
      toast.error("Impossible de charger les partages");
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id]);

  useEffect(() => {
    fetchShares();
  }, [fetchShares]);

  const activeShares = shares.filter((s) => s.status !== "Révoqué");
  const atLimit = activeShares.length >= MAX_SHARES;

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!form.email.trim()) {
      toast.error("L'email est requis");
      return;
    }
    if (atLimit) {
      toast.error(`Vous avez atteint la limite de ${MAX_SHARES} partages actifs`);
      return;
    }

    setSending(true);
    try {
      const token = generateToken();
      const record = await pb.collection("family_access").create({
        userId: currentUser.id,
        sharedWithEmail: form.email.trim(),
        sharedWithName: form.name.trim(),
        permissions: form.permissions,
        status: "En attente",
        inviteToken: token,
      });

      // Try to notify the shared user if they have an account
      try {
        const targetUser = await pb.collection("users").getFirstListItem(
          `email = "${form.email.trim()}"`
        );
        if (targetUser?.id) {
          await pb.collection("notifications").create({
            userId: targetUser.id,
            type: "family_invite",
            title: "Invitation de partage dossier",
            message: `${currentUser.name || currentUser.email} vous a invité à consulter son dossier CPI.`,
            read: false,
            link: `/shared-dossier?token=${token}`,
          });
        }
      } catch {
        // No account found — that's fine, invitation is still created
      }

      toast.success("Invitation envoyée !");
      setForm({ email: "", name: "", permissions: "lecture" });
      fetchShares();
    } catch {
      toast.error("Erreur lors de l'invitation");
    } finally {
      setSending(false);
    }
  };

  const handleRevoke = async (id) => {
    if (!window.confirm("Révoquer cet accès ?")) return;
    try {
      await pb.collection("family_access").update(id, { status: "Révoqué" });
      toast.success("Accès révoqué");
      fetchShares();
    } catch {
      toast.error("Erreur lors de la révocation");
    }
  };

  return (
    <>
      <Helmet>
        <title>Partage familial | Mon dossier</title>
      </Helmet>

      <div className="min-h-screen bg-gray-50 p-6 max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Partage familial — Mon dossier</h1>
          <p className="mt-1 text-sm text-gray-500">
            Invitez un membre de votre famille à consulter votre espace client en lecture seule.
          </p>
        </div>

        {/* Info banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex gap-3">
          <Eye className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-700">
            Les membres invités verront votre statut, documents et avancement chantier mais ne pourront pas effectuer d'actions.
          </p>
        </div>

        {/* Limit warning */}
        {atLimit && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-700">
              Vous avez atteint la limite de <strong>{MAX_SHARES} partages actifs</strong>. Révoquez un accès existant pour en créer un nouveau.
            </p>
          </div>
        )}

        {/* Invite form */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <UserPlus className="w-5 h-5 text-[#1400FF]" />
            <h2 className="font-semibold text-gray-900">Inviter un membre</h2>
            <span className="ml-auto text-xs text-gray-400">
              {activeShares.length}/{MAX_SHARES} partages actifs
            </span>
          </div>

          <form onSubmit={handleInvite} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="famille@example.com"
                  required
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1400FF]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Nom (optionnel)</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Prénom Nom"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1400FF]/30"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-2">Niveau d'accès</label>
              <div className="flex flex-col sm:flex-row gap-3">
                {[
                  {
                    value: "lecture",
                    label: "Lecture seule",
                    desc: "Peut voir les informations mais pas agir",
                    icon: Eye,
                  },
                  {
                    value: "complète",
                    label: "Accès complet",
                    desc: "Peut voir tous les détails et documents",
                    icon: ShieldCheck,
                  },
                ].map(({ value, label, desc, icon: Icon }) => (
                  <label
                    key={value}
                    className={`flex items-start gap-3 flex-1 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                      form.permissions === value
                        ? "border-[#1400FF] bg-[#1400FF]/5"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="permissions"
                      value={value}
                      checked={form.permissions === value}
                      onChange={(e) => setForm((f) => ({ ...f, permissions: e.target.value }))}
                      className="sr-only"
                    />
                    <Icon
                      className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        form.permissions === value ? "text-[#1400FF]" : "text-gray-400"
                      }`}
                    />
                    <div>
                      <p className={`text-sm font-medium ${form.permissions === value ? "text-[#1400FF]" : "text-gray-700"}`}>
                        {label}
                      </p>
                      <p className="text-xs text-gray-500">{desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sending || atLimit}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1400FF] text-white text-sm font-medium hover:bg-[#0E00CC] disabled:opacity-50 transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                {sending ? "Envoi…" : "Inviter"}
              </button>
            </div>
          </form>
        </div>

        {/* Current shares */}
        <div>
          <h2 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <LinkIcon className="w-4 h-4 text-[#D38918]" />
            Accès partagés ({shares.length})
          </h2>

          {loading ? (
            <div className="text-center py-8 text-gray-400 text-sm">Chargement…</div>
          ) : shares.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-300 p-8 text-center">
              <Users className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-500">Aucun partage pour le moment</p>
              <p className="text-xs text-gray-400 mt-1">Invitez un membre de votre famille ci-dessus</p>
            </div>
          ) : (
            <div className="space-y-3">
              {shares.map((share) => (
                <ShareCard key={share.id} share={share} onRevoke={handleRevoke} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
