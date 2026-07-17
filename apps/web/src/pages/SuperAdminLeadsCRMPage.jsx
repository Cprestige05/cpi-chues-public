import { useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet";
import {
  Plus,
  Search,
  Filter,
  Download,
  Users,
  Flame,
  RefreshCw,
  CheckCircle2,
  Kanban,
  List,
  Edit2,
  XCircle,
  ArrowRightCircle,
  StickyNote,
  Trash2,
  ChevronDown,
  X,
  User,
  Mail,
  Phone,
  Tag,
  Calendar,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import pb from '@/lib/pocketbaseClient.js';

/* ─── constants ─────────────────────────────────────────────── */
// Pipeline unifié : 3 étapes de prospection (pilotées par l'agent) +
// 4 étapes de dossier (miroir des Actions de Validation de la fiche client) + 2 sorties.
const STATUSES = ["Nouveau", "Contacté", "Qualifié", "Inscrit", "En validation", "Signé", "Enrôlé", "Perdu", "Rejeté"];
// Étapes pilotées automatiquement par le statut du dossier lié (non modifiables à la main).
const DOSSIER_STATUSES = ["Inscrit", "En validation", "Signé", "Enrôlé"];

// Miroir : traduit le statut réel d'un dossier (registrations) en colonne du CRM,
// + un libellé fin affiché en badge sur la carte. Une seule source de vérité.
function mapDossierToColumn(regStatus) {
  const s = regStatus || "";
  if (s === "Rejeté") return { col: "Rejeté", label: "Dossier rejeté" };
  if (["Commande créée", "Construction en cours", "EnCours"].includes(s))
    return { col: "Enrôlé", label: s === "Construction en cours" ? "Construction en cours" : "Commande créée" };
  if (s === "Signé") return { col: "Signé", label: "Convention signée" };
  if (["Pré-approuvé", "Accord CBAO", "Virement reçu — en vérification", "Contrat signé — documents déposés"].includes(s))
    return { col: "En validation", label: s.replace(" — en vérification", "").replace(" — documents déposés", "") };
  // Nouveau / En traitement / autre → dossier reçu, en cours de constitution.
  return { col: "Inscrit", label: "Dossier reçu" };
}

// Rang de progression dans le funnel (Perdu/Rejeté = abandons, hors funnel).
const RANK = { "Nouveau": 0, "Contacté": 1, "Qualifié": 2, "Inscrit": 3, "En validation": 4, "Signé": 5, "Enrôlé": 6 };
// Étapes cumulatives du funnel : chaque étape = « a atteint au moins ce rang ».
const FUNNEL_STEPS = [
  { key: "leads", label: "Leads captés", minRank: 0 },
  { key: "contactes", label: "Contactés", minRank: 1 },
  { key: "qualifies", label: "Qualifiés", minRank: 2 },
  { key: "dossier", label: "En dossier", minRank: 3 },
  { key: "signes", label: "Signés", minRank: 5 },
  { key: "enroles", label: "Enrôlés", minRank: 6 },
];
const SOURCES = ["Site web", "Newsletter", "Simulateur", "Contact", "WhatsApp", "Recommandation", "Foire", "Réseaux sociaux", "Autre"];
const INTERESTS = ["PARCELLE", "F3", "F4", "F4_R1", "Non défini"];

const STATUS_COLORS = {
  Nouveau: "bg-blue-100 text-blue-800",
  Contacté: "bg-purple-100 text-purple-800",
  Qualifié: "bg-fuchsia-100 text-fuchsia-800",
  Inscrit: "bg-amber-100 text-amber-800",
  "En validation": "bg-teal-100 text-teal-800",
  Signé: "bg-indigo-100 text-indigo-800",
  Enrôlé: "bg-emerald-100 text-emerald-800",
  Perdu: "bg-gray-100 text-gray-600",
  Rejeté: "bg-red-100 text-red-700",
};

const SOURCE_COLORS = {
  "Site web": "bg-blue-50 text-blue-700 border border-blue-200",
  Newsletter: "bg-sky-50 text-sky-700 border border-sky-200",
  Simulateur: "bg-violet-50 text-violet-700 border border-violet-200",
  Contact: "bg-cyan-50 text-cyan-700 border border-cyan-200",
  WhatsApp: "bg-green-50 text-green-700 border border-green-200",
  Recommandation: "bg-pink-50 text-pink-700 border border-pink-200",
  Foire: "bg-amber-50 text-amber-700 border border-amber-200",
  "Réseaux sociaux": "bg-indigo-50 text-indigo-700 border border-indigo-200",
  Autre: "bg-gray-50 text-gray-600 border border-gray-200",
};

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  source: "Site web",
  status: "Nouveau",
  priorite: "Tiède",
  programme: "",
  interest: "Non défini",
  notes: "",
  assignedTo: "",
  lastContact: "",
  relanceLe: "",
  registrationId: "",
};

const PRIORITES = ["Chaud", "Tiède", "Froid"];
const PRIORITE_COLORS = {
  Chaud: "bg-red-100 text-red-700",
  Tiède: "bg-amber-100 text-amber-700",
  Froid: "bg-slate-100 text-slate-600",
};

/* ─── helpers ───────────────────────────────────────────────── */
function lastContactColor(dateStr) {
  if (!dateStr) return "text-gray-400";
  const days = (Date.now() - new Date(dateStr).getTime()) / 86400000;
  if (days < 3) return "text-green-600";
  if (days <= 7) return "text-yellow-600";
  return "text-red-600";
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function csvCell(v) {
  const s = (v == null ? "" : String(v)).replace(/"/g, '""');
  return `"${s}"`;
}
function buildCSV(leads) {
  const headers = [
    "Prénom", "Nom", "Email", "Téléphone", "Source", "Statut", "Priorité",
    "Programme", "Intérêt", "Assigné à", "Dernier contact", "Prochaine relance",
    "Statut dossier", "Lien dossier", "Notes",
  ];
  const rows = leads.map((l) => [
    l.firstName, l.lastName, l.email, l.phone, l.source, l.status, l.priorite,
    l.programme, l.interest, l.assignedTo, l.lastContact, l.relanceLe,
    l.dossierLabel || "", l.registrationId ? `/superadmin/inscriptions/${l.registrationId}` : "",
    l.notes,
  ].map(csvCell));
  return [headers.map(csvCell).join(","), ...rows.map((r) => r.join(","))].join("\n");
}

/* ─── sub-components ────────────────────────────────────────── */
function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 px-5 py-4 flex items-center gap-4 shadow-sm">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function LeadFormModal({ open, onClose, onSave, initial }) {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(initial || EMPTY_FORM);
  }, [initial, open]);

  if (!open) return null;

  const handle = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">
            {initial?.id ? "Modifier le lead" : "Nouveau lead"}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={submit} className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            ["firstName", "Prénom", "text"],
            ["lastName", "Nom", "text"],
            ["email", "Email", "email"],
            ["phone", "Téléphone", "tel"],
            ["programme", "Programme", "text"],
            ["assignedTo", "Assigné à (email admin)", "email"],
          ].map(([key, label, type]) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
              <input
                type={type}
                value={form[key]}
                onChange={handle(key)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
              />
            </div>
          ))}

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Source</label>
            <select
              value={form.source}
              onChange={handle("source")}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
            >
              {SOURCES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Statut</label>
            <select
              value={form.status}
              onChange={handle("status")}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
            >
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Priorité</label>
            <select
              value={form.priorite || "Tiède"}
              onChange={handle("priorite")}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
            >
              {PRIORITES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Intérêt</label>
            <select
              value={form.interest}
              onChange={handle("interest")}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
            >
              {INTERESTS.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Dernier contact</label>
            <input
              type="date"
              value={form.lastContact ? form.lastContact.slice(0, 10) : ""}
              onChange={(e) => setForm((f) => ({ ...f, lastContact: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Prochaine relance</label>
            <input
              type="date"
              value={form.relanceLe ? form.relanceLe.slice(0, 10) : ""}
              onChange={(e) => setForm((f) => ({ ...f, relanceLe: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={handle("notes")}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30 resize-none"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#8B1A1A] text-white text-sm font-medium hover:bg-[#7a1717] disabled:opacity-50"
            >
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function NoteModal({ open, onClose, lead, onSave }) {
  const [note, setNote] = useState(lead?.notes || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNote(lead?.notes || "");
  }, [lead]);

  if (!open || !lead) return null;

  const submit = async () => {
    setSaving(true);
    try {
      await onSave(lead.id, note);
      onClose();
    } catch {
      toast.error("Erreur");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">
            Notes — {lead.firstName} {lead.lastName}
          </h2>
          <button onClick={onClose}><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <div className="p-6">
          <textarea
            rows={6}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
            placeholder="Ajouter une note…"
          />
          <div className="flex justify-end gap-3 mt-4">
            <button onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50">
              Annuler
            </button>
            <button
              onClick={submit}
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#8B1A1A] text-white text-sm font-medium hover:bg-[#7a1717] disabled:opacity-50"
            >
              {saving ? "Enregistrement…" : "Sauvegarder"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LeadCard({ lead, onEdit, onMarkLost, onConvert, onNote, onDelete, selected, onSelect }) {
  return (
    <div className={`bg-white rounded-xl border shadow-sm p-4 space-y-3 transition-all ${selected ? "ring-2 ring-[#8B1A1A]" : "border-gray-200"}`}>
      <div className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelect(lead.id)}
          className="mt-1 accent-[#8B1A1A]"
        />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 text-sm truncate">
            {lead.firstName} {lead.lastName}
          </p>
          <p className="text-xs text-gray-500 flex items-center gap-1">
            <Mail className="w-3 h-3" /> {lead.email || "—"}
          </p>
          <p className="text-xs text-gray-500 flex items-center gap-1">
            <Phone className="w-3 h-3" /> {lead.phone || "—"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        {lead.priorite && (
          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${PRIORITE_COLORS[lead.priorite] || "bg-gray-100 text-gray-600"}`}>
            {lead.priorite}
          </span>
        )}
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${SOURCE_COLORS[lead.source] || "bg-gray-100 text-gray-600"}`}>
          {lead.source}
        </span>
        {lead.interest && lead.interest !== "Non défini" && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-[#C8A96E]/20 text-[#8B1A1A] font-medium">
            {lead.interest}
          </span>
        )}
        {lead.dossierLabel && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-white font-medium">
            {lead.dossierLabel}
          </span>
        )}
      </div>

      {lead.programme && (
        <p className="text-xs text-gray-600 flex items-center gap-1">
          <Building2 className="w-3 h-3" /> {lead.programme}
        </p>
      )}

      {lead.lastContact && (
        <p className={`text-xs flex items-center gap-1 ${lastContactColor(lead.lastContact)}`}>
          <Calendar className="w-3 h-3" /> {formatDate(lead.lastContact)}
        </p>
      )}

      {lead.notes && (
        <p className="text-xs text-gray-500 italic line-clamp-2 border-t pt-2">{lead.notes}</p>
      )}

      <div className="flex flex-wrap gap-1 pt-1 border-t">
        <button
          onClick={() => onEdit(lead)}
          className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700"
        >
          <Edit2 className="w-3 h-3" /> Modifier
        </button>
        <button
          onClick={() => onNote(lead)}
          className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700"
        >
          <StickyNote className="w-3 h-3" /> Note
        </button>
        {!lead.registrationId && (
          <button
            onClick={() => onMarkLost(lead)}
            className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-500"
          >
            <XCircle className="w-3 h-3" /> Perdu
          </button>
        )}
        {lead.registrationId ? (
          <a
            href={`/superadmin/inscriptions/${lead.registrationId}`}
            className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-medium"
          >
            <ArrowRightCircle className="w-3 h-3" /> Voir le dossier
          </a>
        ) : (
          <button
            onClick={() => onConvert(lead)}
            className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-green-50 hover:bg-green-100 text-green-700 font-medium"
          >
            <ArrowRightCircle className="w-3 h-3" /> Convertir
          </button>
        )}
        <button
          onClick={() => onDelete(lead.id)}
          className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

/* ─── Funnel view ───────────────────────────────────────────── */
function FunnelView({ leads }) {
  const rankOf = (l) => (RANK[l.status] != null ? RANK[l.status] : -1);
  const active = leads.filter((l) => RANK[l.status] != null);
  const steps = FUNNEL_STEPS.map((s) => ({ ...s, count: active.filter((l) => rankOf(l) >= s.minRank).length }));
  const total = steps[0]?.count || 0;
  const lost = leads.filter((l) => l.status === "Perdu" || l.status === "Rejeté").length;

  const canaux = [...new Set(leads.map((l) => l.source || "—"))];
  const byCanal = canaux
    .map((c) => {
      const ls = leads.filter((l) => (l.source || "—") === c);
      const dossier = ls.filter((l) => rankOf(l) >= 3).length;
      const signes = ls.filter((l) => rankOf(l) >= 5).length;
      return { canal: c, total: ls.length, dossier, signes, taux: ls.length ? Math.round((dossier / ls.length) * 100) : 0 };
    })
    .sort((a, b) => b.total - a.total);

  const STEP_COLORS = ["bg-blue-500", "bg-purple-500", "bg-fuchsia-500", "bg-amber-500", "bg-indigo-500", "bg-emerald-500"];

  return (
    <div className="space-y-6">
      {/* Funnel bars */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Entonnoir de conversion (tous canaux)</h3>
        <div className="space-y-2.5">
          {steps.map((s, i) => {
            const pctTotal = total ? Math.round((s.count / total) * 100) : 0;
            const prev = i > 0 ? steps[i - 1].count : s.count;
            const pctPrev = prev ? Math.round((s.count / prev) * 100) : 100;
            return (
              <div key={s.key} className="flex items-center gap-3">
                <span className="w-28 shrink-0 text-xs font-medium text-gray-600">{s.label}</span>
                <div className="flex-1 bg-gray-100 rounded-lg h-8 overflow-hidden relative">
                  <div className={`${STEP_COLORS[i]} h-full rounded-lg flex items-center px-3 transition-all`} style={{ width: `${Math.max(pctTotal, 6)}%` }}>
                    <span className="text-xs font-bold text-white tabular-nums">{s.count}</span>
                  </div>
                </div>
                <span className="w-12 shrink-0 text-xs text-gray-500 text-right tabular-nums">{pctTotal}%</span>
                <span className="w-24 shrink-0 text-[11px] text-gray-400 text-right">{i > 0 ? `${pctPrev}% de l'étape` : "—"}</span>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-4 mt-4 pt-3 border-t border-gray-100 text-xs">
          <span className="text-gray-500">Conversion lead → dossier : <b className="text-gray-900">{total ? Math.round((steps[3].count / total) * 100) : 0}%</b></span>
          <span className="text-gray-500">Conversion lead → signé : <b className="text-gray-900">{total ? Math.round((steps[4].count / total) * 100) : 0}%</b></span>
          <span className="text-gray-500">Abandons (perdus / rejetés) : <b className="text-gray-900">{lost}</b></span>
        </div>
      </div>

      {/* Par canal */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <h3 className="text-sm font-semibold text-gray-700 px-5 pt-4 pb-2">Performance par canal d'acquisition</h3>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-y border-gray-200 text-xs text-gray-500">
            <tr>
              <th className="text-left px-5 py-2 font-medium">Canal</th>
              <th className="text-right px-4 py-2 font-medium">Leads</th>
              <th className="text-right px-4 py-2 font-medium">En dossier</th>
              <th className="text-right px-4 py-2 font-medium">Signés</th>
              <th className="text-right px-5 py-2 font-medium">Taux conv.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {byCanal.map((r) => (
              <tr key={r.canal} className="hover:bg-gray-50">
                <td className="px-5 py-2.5">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${SOURCE_COLORS[r.canal] || "bg-gray-100 text-gray-600"}`}>{r.canal}</span>
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums font-medium text-gray-900">{r.total}</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-gray-700">{r.dossier}</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-gray-700">{r.signes}</td>
                <td className="px-5 py-2.5 text-right">
                  <span className={`text-xs font-semibold tabular-nums ${r.taux >= 30 ? "text-emerald-600" : r.taux >= 10 ? "text-amber-600" : "text-gray-400"}`}>{r.taux}%</span>
                </td>
              </tr>
            ))}
            {byCanal.length === 0 && (
              <tr><td colSpan={5} className="px-5 py-6 text-center text-gray-400 text-xs">Aucun lead.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── Relances view ─────────────────────────────────────────── */
function RelancesView({ leads, onRelance, onEdit }) {
  const today = new Date().toISOString().slice(0, 10);
  const prospects = leads.filter((l) => (RANK[l.status] != null ? RANK[l.status] : 9) <= 2);
  const prioRank = { Chaud: 0, Tiède: 1, Froid: 2 };
  const isDue = (l) => l.relanceLe && l.relanceLe.slice(0, 10) <= today;
  const sorted = [...prospects].sort((a, b) => {
    const d = (isDue(a) ? 0 : 1) - (isDue(b) ? 0 : 1);
    if (d !== 0) return d;
    const p = (prioRank[a.priorite] ?? 1) - (prioRank[b.priorite] ?? 1);
    if (p !== 0) return p;
    return (a.lastContact || "").localeCompare(b.lastContact || "");
  });
  const dueCount = prospects.filter(isDue).length;

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">File de relances</h3>
        <span className="text-xs font-medium text-gray-500">
          {prospects.length} prospect(s) · <b className={dueCount ? "text-red-600" : "text-gray-500"}>{dueCount} à relancer</b>
        </span>
      </div>
      {sorted.length === 0 ? (
        <p className="text-sm text-gray-400 italic text-center py-10">Aucun prospect en cours de qualification.</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {sorted.map((l) => {
            const due = isDue(l);
            return (
              <div key={l.id} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 flex-wrap">
                <div className="flex-1 min-w-40">
                  <p className="text-sm font-medium text-gray-900">{l.firstName} {l.lastName}</p>
                  <p className="text-xs text-gray-500">{l.email || l.phone || "—"}</p>
                </div>
                {l.priorite && (
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${PRIORITE_COLORS[l.priorite] || "bg-gray-100"}`}>{l.priorite}</span>
                )}
                <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[l.status] || ""}`}>{l.status}</span>
                <div className="w-40 text-xs text-gray-500">
                  <div>Dernier : {l.lastContact ? formatDate(l.lastContact) : "jamais"}</div>
                  <div className={due ? "text-red-600 font-semibold" : "text-gray-400"}>
                    Relance : {l.relanceLe ? formatDate(l.relanceLe) : "non planifiée"}{due ? " ⚠︎" : ""}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => onRelance(l)} className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-[#8B1A1A] text-white hover:bg-[#7a1717]">
                    <Phone className="w-3 h-3" /> Relancé
                  </button>
                  <button onClick={() => onEdit(l)} className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-100">
                    <Edit2 className="w-3 h-3" /> Ouvrir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─── main page ─────────────────────────────────────────────── */
export default function SuperAdminLeadsCRMPage() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("kanban"); // "kanban" | "list"
  const [showForm, setShowForm] = useState(false);
  const [editLead, setEditLead] = useState(null);
  const [noteTarget, setNoteTarget] = useState(null);
  const [selected, setSelected] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterSource, setFilterSource] = useState("");
  const [filterAdmin, setFilterAdmin] = useState("");

  // Bulk
  const [bulkStatus, setBulkStatus] = useState("");
  const [bulkAdmin, setBulkAdmin] = useState("");

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const records = await pb.collection("leads").getFullList({ sort: "-created" });

      // Synchro miroir : pour les leads convertis, la colonne suit le statut réel du dossier.
      const regIds = [...new Set(records.filter((l) => l.registrationId).map((l) => l.registrationId))];
      let regMap = {};
      if (regIds.length) {
        try {
          const filter = regIds.map((id) => `id="${id}"`).join(" || ");
          const regs = await pb.collection("registrations").getFullList({ filter, fields: "id,status" });
          regMap = Object.fromEntries(regs.map((r) => [r.id, r.status]));
        } catch { /* si les dossiers ne sont pas lisibles, on garde le statut stocké */ }
      }
      const enriched = records.map((l) => {
        if (l.registrationId && regMap[l.registrationId] !== undefined) {
          const { col, label } = mapDossierToColumn(regMap[l.registrationId]);
          return { ...l, status: col, dossierLabel: label };
        }
        return l;
      });
      setLeads(enriched);
    } catch {
      toast.error("Impossible de charger les leads");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const filtered = leads.filter((l) => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      `${l.firstName} ${l.lastName} ${l.email}`.toLowerCase().includes(q);
    const matchStatus = !filterStatus || l.status === filterStatus;
    const matchSource = !filterSource || l.source === filterSource;
    const matchAdmin = !filterAdmin || (l.assignedTo || "").includes(filterAdmin);
    return matchSearch && matchStatus && matchSource && matchAdmin;
  });

  const stats = {
    total: leads.length,
    nouveaux: leads.filter((l) => l.status === "Nouveau").length,
    qualifies: leads.filter((l) => l.status === "Qualifié").length,
    enroles: leads.filter((l) => DOSSIER_STATUSES.includes(l.status)).length,
  };

  const handleSave = async (form) => {
    if (editLead?.id) {
      await pb.collection("leads").update(editLead.id, form);
      toast.success("Lead mis à jour");
    } else {
      await pb.collection("leads").create(form);
      toast.success("Lead créé");
    }
    setEditLead(null);
    fetchLeads();
  };

  const handleMarkLost = async (lead) => {
    await pb.collection("leads").update(lead.id, { status: "Perdu" });
    toast.info("Lead marqué comme perdu");
    fetchLeads();
  };

  const handleConvert = async (lead) => {
    if (lead.registrationId) {
      toast.info("Ce lead est déjà rattaché à un dossier.");
      return;
    }
    try {
      // Mapping vers le schéma réel de "registrations" : programme→program,
      // interest→propertyType, statut cohérent avec le workflow CBAO (Reçu).
      const reg = await pb.collection("registrations").create({
        firstName: lead.firstName,
        lastName: lead.lastName,
        email: lead.email,
        phone: lead.phone,
        program: lead.programme || "",
        propertyType: lead.interest && lead.interest !== "Non défini" ? lead.interest : "",
        status: "En traitement",
        date_recu: new Date().toISOString(),
        notes_admin: lead.notes
          ? `Origine : CRM Leads (source ${lead.source || "—"}).\n${lead.notes}`
          : `Origine : CRM Leads (source ${lead.source || "—"}).`,
      });
      // Le lead passe en "Inscrit" et garde le lien vers son dossier.
      await pb.collection("leads").update(lead.id, { status: "Inscrit", registrationId: reg.id });
      // Trace dans l'historique du dossier.
      pb.collection("dossier_history").create({
        registration_id: reg.id,
        action: "status_change",
        from_status: "",
        to_status: "En traitement",
        author: "CRM Leads",
        note: `Dossier créé par conversion du lead ${lead.firstName} ${lead.lastName}`,
      }).catch(() => {});
      toast.success(`${lead.firstName} ${lead.lastName} converti en inscription`);
      fetchLeads();
    } catch (err) {
      toast.error("Erreur lors de la conversion");
    }
  };

  const handleSaveNote = async (id, notes) => {
    await pb.collection("leads").update(id, { notes });
    toast.success("Note enregistrée");
    fetchLeads();
  };

  // Marque le lead comme recontacté aujourd'hui et planifie la prochaine relance à +7 jours.
  const handleRelance = async (lead) => {
    const today = new Date().toISOString().slice(0, 10);
    const next = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    await pb.collection("leads").update(lead.id, { lastContact: today, relanceLe: next });
    toast.success(`Relance enregistrée — prochaine relance le ${formatDate(next)}.`);
    fetchLeads();
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ce lead définitivement ?")) return;
    await pb.collection("leads").delete(id);
    toast.success("Lead supprimé");
    setSelected((s) => s.filter((x) => x !== id));
    fetchLeads();
  };

  const toggleSelect = (id) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const handleBulkStatus = async () => {
    if (!bulkStatus || !selected.length) return;
    await Promise.all(selected.map((id) => pb.collection("leads").update(id, { status: bulkStatus })));
    toast.success(`${selected.length} lead(s) mis à jour`);
    setSelected([]);
    setBulkStatus("");
    fetchLeads();
  };

  const handleBulkAssign = async () => {
    if (!bulkAdmin || !selected.length) return;
    await Promise.all(selected.map((id) => pb.collection("leads").update(id, { assignedTo: bulkAdmin })));
    toast.success(`${selected.length} lead(s) assignés`);
    setSelected([]);
    setBulkAdmin("");
    fetchLeads();
  };

  const handleBulkDelete = async () => {
    if (!selected.length) return;
    if (!window.confirm(`Supprimer ${selected.length} lead(s) ?`)) return;
    await Promise.all(selected.map((id) => pb.collection("leads").delete(id)));
    toast.success("Leads supprimés");
    setSelected([]);
    fetchLeads();
  };

  const handleExport = () => {
    const csv = buildCSV(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leads_cpi_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Helmet>
        <title>CRM Leads | SuperAdmin</title>
      </Helmet>

      <div className="min-h-screen bg-gray-50 p-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">CRM Leads</h1>
            <p className="text-sm text-gray-500">Gérez vos prospects avant inscription</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-gray-200 bg-white p-0.5">
              {[
                { key: "kanban", icon: Kanban, label: "Kanban" },
                { key: "list", icon: List, label: "Liste" },
                { key: "funnel", icon: Filter, label: "Funnel" },
                { key: "relances", icon: Phone, label: "Relances" },
              ].map((v) => (
                <button
                  key={v.key}
                  onClick={() => setViewMode(v.key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-sm transition-colors ${viewMode === v.key ? "bg-[#8B1A1A] text-white" : "text-gray-600 hover:bg-gray-50"}`}
                >
                  <v.icon className="w-4 h-4" /> <span className="hidden sm:inline">{v.label}</span>
                </button>
              ))}
            </div>
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm text-gray-600 hover:bg-gray-50"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button
              onClick={() => { setEditLead(null); setShowForm(true); }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#8B1A1A] text-white text-sm font-medium hover:bg-[#7a1717]"
            >
              <Plus className="w-4 h-4" /> Nouveau lead
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <StatCard label="Total leads" value={stats.total} icon={Users} color="bg-[#8B1A1A]" />
          <StatCard label="Nouveaux" value={stats.nouveaux} icon={RefreshCw} color="bg-blue-500" />
          <StatCard label="Qualifiés" value={stats.qualifies} icon={Flame} color="bg-fuchsia-500" />
          <StatCard label="En dossier" value={stats.enroles} icon={CheckCircle2} color="bg-emerald-500" />
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, email…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
          >
            <option value="">Tous les statuts</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select
            value={filterSource}
            onChange={(e) => setFilterSource(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
          >
            <option value="">Toutes les sources</option>
            {SOURCES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <input
            value={filterAdmin}
            onChange={(e) => setFilterAdmin(e.target.value)}
            placeholder="Admin assigné…"
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/30"
          />
          <button
            onClick={() => { setSearch(""); setFilterStatus(""); setFilterSource(""); setFilterAdmin(""); }}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
          >
            <X className="w-3.5 h-3.5" /> Réinitialiser
          </button>
        </div>

        {/* Bulk actions */}
        {selected.length > 0 && (
          <div className="bg-[#8B1A1A]/5 border border-[#8B1A1A]/20 rounded-xl p-3 mb-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-[#8B1A1A]">{selected.length} sélectionné(s)</span>
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs"
            >
              <option value="">Changer statut…</option>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button
              onClick={handleBulkStatus}
              disabled={!bulkStatus}
              className="px-3 py-1.5 bg-[#8B1A1A] text-white rounded-lg text-xs disabled:opacity-40"
            >
              Appliquer statut
            </button>
            <input
              value={bulkAdmin}
              onChange={(e) => setBulkAdmin(e.target.value)}
              placeholder="Email admin…"
              className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs"
            />
            <button
              onClick={handleBulkAssign}
              disabled={!bulkAdmin}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs disabled:opacity-40"
            >
              Assigner
            </button>
            <button
              onClick={handleBulkDelete}
              className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs"
            >
              Supprimer
            </button>
            <button
              onClick={() => setSelected([])}
              className="ml-auto text-xs text-gray-500 hover:text-gray-700"
            >
              Désélectionner
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-40 text-gray-400">Chargement…</div>
        ) : viewMode === "kanban" ? (
          /* ── KANBAN VIEW ── */
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4 min-w-max">
              {STATUSES.map((status) => {
                const cols = filtered.filter((l) => l.status === status);
                return (
                  <div key={status} className="w-72 flex-shrink-0">
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[status]}`}>
                        {status}
                      </span>
                      <span className="text-xs text-gray-400 font-medium">{cols.length}</span>
                    </div>
                    <div className="space-y-3 min-h-24">
                      {cols.length === 0 && (
                        <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center text-xs text-gray-400">
                          Aucun lead
                        </div>
                      )}
                      {cols.map((lead) => (
                        <LeadCard
                          key={lead.id}
                          lead={lead}
                          onEdit={(l) => { setEditLead(l); setShowForm(true); }}
                          onMarkLost={handleMarkLost}
                          onConvert={handleConvert}
                          onNote={setNoteTarget}
                          onDelete={handleDelete}
                          selected={selected.includes(lead.id)}
                          onSelect={toggleSelect}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : viewMode === "funnel" ? (
          /* ── FUNNEL VIEW ── */
          <FunnelView leads={leads} />
        ) : viewMode === "relances" ? (
          /* ── RELANCES VIEW ── */
          <RelancesView leads={filtered} onRelance={handleRelance} onEdit={(l) => { setEditLead(l); setShowForm(true); }} />
        ) : (
          /* ── LIST VIEW ── */
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="w-8 px-4 py-3">
                    <input
                      type="checkbox"
                      className="accent-[#8B1A1A]"
                      checked={selected.length === filtered.length && filtered.length > 0}
                      onChange={() =>
                        setSelected(selected.length === filtered.length ? [] : filtered.map((l) => l.id))
                      }
                    />
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Nom</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Email / Tél</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Source</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Statut</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Intérêt</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Dernier contact</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-gray-400">
                      Aucun lead trouvé
                    </td>
                  </tr>
                )}
                {filtered.map((lead) => (
                  <tr key={lead.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(lead.id)}
                        onChange={() => toggleSelect(lead.id)}
                        className="accent-[#8B1A1A]"
                      />
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {lead.firstName} {lead.lastName}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      <p>{lead.email}</p>
                      <p className="text-xs">{lead.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${SOURCE_COLORS[lead.source] || ""}`}>
                        {lead.source}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[lead.status]}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{lead.interest}</td>
                    <td className={`px-4 py-3 text-xs ${lastContactColor(lead.lastContact)}`}>
                      {formatDate(lead.lastContact)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => { setEditLead(lead); setShowForm(true); }}
                          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
                          title="Modifier"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setNoteTarget(lead)}
                          className="p-1.5 rounded hover:bg-blue-50 text-blue-500"
                          title="Note"
                        >
                          <StickyNote className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleConvert(lead)}
                          className="p-1.5 rounded hover:bg-green-50 text-green-600"
                          title="Convertir"
                        >
                          <ArrowRightCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleMarkLost(lead)}
                          className="p-1.5 rounded hover:bg-gray-100 text-gray-400"
                          title="Perdu"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(lead.id)}
                          className="p-1.5 rounded hover:bg-red-50 text-red-500"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* Modals */}
      <LeadFormModal
        open={showForm}
        onClose={() => { setShowForm(false); setEditLead(null); }}
        onSave={handleSave}
        initial={editLead}
      />
      <NoteModal
        open={!!noteTarget}
        onClose={() => setNoteTarget(null)}
        lead={noteTarget}
        onSave={handleSaveNote}
      />
    </>
  );
}
