
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  ChevronLeft, ChevronRight, Plus, CalendarDays, Clock, User, Mail,
  Phone, Loader2, Pencil, Trash2, X, AlertCircle, CheckCircle2, Info
} from 'lucide-react';
import { toast } from 'sonner';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addMonths, subMonths, isSameDay, isSameMonth, isToday, parseISO,
  addDays, getDay } from 'date-fns';
import { fr } from 'date-fns/locale';

import pb from '@/lib/pocketbaseClient.js';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';

// ── Constants ─────────────────────────────────────────────────────────────────

const APPOINTMENT_TYPES = [
  'Visite terrain',
  'Signature contrat',
  'Consultation',
  'Appel téléphonique',
];

const APPOINTMENT_STATUSES = [
  'Planifié',
  'Confirmé',
  'Annulé',
  'Terminé',
];

const DURATION_OPTIONS = [15, 30, 45, 60, 90];

const TYPE_COLORS = {
  'Visite terrain':       { dot: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  'Signature contrat':    { dot: 'bg-blue-500',    badge: 'bg-blue-100 text-blue-800 border-blue-200' },
  'Consultation':         { dot: 'bg-amber-500',   badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  'Appel téléphonique':   { dot: 'bg-purple-500',  badge: 'bg-purple-100 text-purple-800 border-purple-200' },
};

const STATUS_COLORS = {
  'Planifié': 'bg-blue-100 text-blue-800 border-blue-200',
  'Confirmé': 'bg-green-100 text-green-800 border-green-200',
  'Annulé':   'bg-red-100 text-red-800 border-red-200',
  'Terminé':  'bg-gray-100 text-gray-600 border-gray-200',
};

const DAYS_OF_WEEK = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const EMPTY_FORM = {
  title: '',
  description: '',
  date: format(new Date(), 'yyyy-MM-dd'),
  time: '09:00',
  duration: 30,
  clientName: '',
  clientEmail: '',
  type: 'Consultation',
  status: 'Planifié',
  notes: '',
};

// ── Helpers ────────────────────────────────────────────────────────────────────

function buildCalendarDays(currentMonth) {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  // ISO week: Monday = 0
  let calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  let calEnd   = endOfWeek(monthEnd,   { weekStartsOn: 1 });

  const days = [];
  let d = calStart;
  while (d <= calEnd) {
    days.push(d);
    d = addDays(d, 1);
  }
  return days;
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function AppointmentDot({ type }) {
  const color = TYPE_COLORS[type]?.dot ?? 'bg-slate-400';
  return <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${color}`} title={type} />;
}

function StatusBadge({ status }) {
  const cls = STATUS_COLORS[status] ?? 'bg-gray-100 text-gray-600';
  return <Badge variant="outline" className={`text-xs px-2 py-0.5 ${cls}`}>{status}</Badge>;
}

function TypeBadge({ type }) {
  const cls = TYPE_COLORS[type]?.badge ?? 'bg-slate-100 text-slate-700';
  return <Badge variant="outline" className={`text-xs px-2 py-0.5 ${cls}`}>{type}</Badge>;
}

// ── Main Component ─────────────────────────────────────────────────────────────

const SuperAdminCalendarPage = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [collectionMissing, setCollectionMissing] = useState(false);

  const [selectedDay, setSelectedDay] = useState(new Date());
  const [filterType, setFilterType] = useState('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const monthStart = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
      const monthEnd   = format(endOfMonth(currentMonth),   'yyyy-MM-dd');

      const records = await pb.collection('appointments').getFullList({
        filter: `date >= "${monthStart}" && date <= "${monthEnd}"`,
        sort: 'date,time',
        $autoCancel: false,
      });
      setAppointments(records);
      setCollectionMissing(false);
    } catch (err) {
      // Any error → treat as collection unavailable (no toast spam when collection not yet created)
      setCollectionMissing(true);
      console.warn('[Calendar] Collection unavailable or error:', err?.status, err?.message);
    } finally {
      setLoading(false);
    }
  }, [currentMonth]);

  useEffect(() => { fetchAppointments(); }, [fetchAppointments]);

  // ── Derived data ───────────────────────────────────────────────────────────

  const calendarDays = buildCalendarDays(currentMonth);

  const appointmentsByDate = appointments.reduce((acc, appt) => {
    const key = appt.date?.slice(0, 10);
    if (!acc[key]) acc[key] = [];
    acc[key].push(appt);
    return acc;
  }, {});

  const selectedDateKey = format(selectedDay, 'yyyy-MM-dd');
  const dayAppointments = (appointmentsByDate[selectedDateKey] ?? []).filter(
    a => filterType === 'all' || a.type === filterType
  );

  // ── Handlers ───────────────────────────────────────────────────────────────

  const openNewForm = (day) => {
    setEditingAppt(null);
    setFormData({ ...EMPTY_FORM, date: format(day ?? selectedDay, 'yyyy-MM-dd') });
    setIsFormOpen(true);
  };

  const openEditForm = (appt) => {
    setEditingAppt(appt);
    setFormData({
      title:       appt.title       ?? '',
      description: appt.description ?? '',
      date:        appt.date?.slice(0, 10) ?? '',
      time:        appt.time        ?? '09:00',
      duration:    appt.duration    ?? 30,
      clientName:  appt.clientName  ?? '',
      clientEmail: appt.clientEmail ?? '',
      type:        appt.type        ?? 'Consultation',
      status:      appt.status      ?? 'Planifié',
      notes:       appt.notes       ?? '',
    });
    setIsFormOpen(true);
  };

  const handleSave = async () => {
    if (!formData.title.trim()) { toast.error('Le titre est obligatoire.'); return; }
    if (!formData.date)         { toast.error('La date est obligatoire.'); return; }
    if (!formData.clientName.trim()) { toast.error('Le nom du client est obligatoire.'); return; }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        duration: Number(formData.duration),
      };

      if (editingAppt) {
        await pb.collection('appointments').update(editingAppt.id, payload, { $autoCancel: false });
        toast.success('Rendez-vous modifié avec succès.');
      } else {
        await pb.collection('appointments').create(payload, { $autoCancel: false });
        toast.success('Rendez-vous créé avec succès.');
      }

      setIsFormOpen(false);
      fetchAppointments();
    } catch (err) {
      console.error('Erreur sauvegarde RDV:', err);
      toast.error("Erreur lors de l'enregistrement du rendez-vous.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (apptId) => {
    if (!window.confirm('Supprimer ce rendez-vous ?')) return;
    setDeletingId(apptId);
    try {
      await pb.collection('appointments').delete(apptId, { $autoCancel: false });
      toast.success('Rendez-vous supprimé.');
      fetchAppointments();
    } catch (err) {
      console.error('Erreur suppression:', err);
      toast.error('Impossible de supprimer ce rendez-vous.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusUpdate = async (appt, newStatus) => {
    try {
      await pb.collection('appointments').update(appt.id, { status: newStatus }, { $autoCancel: false });
      toast.success(`Statut mis à jour : ${newStatus}`);
      fetchAppointments();
    } catch (err) {
      toast.error('Impossible de mettre à jour le statut.');
    }
  };

  const handleField = (key, value) => setFormData(p => ({ ...p, [key]: value }));

  // ── Render ──────────────────────────────────────────────────────────────────

  if (collectionMissing) {
    return (
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <Helmet><title>Calendrier | SuperAdmin</title></Helmet>

        {/* Header */}
        <div className="flex items-center gap-3">
          <CalendarDays className="text-[#C8A96E]" size={28} />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Calendrier des rendez-vous</h1>
            <p className="text-slate-500 text-sm">Configuration requise</p>
          </div>
        </div>

        {/* Missing collection card */}
        <Card className="border-amber-300 bg-gradient-to-br from-amber-50 to-orange-50 shadow-md">
          <CardContent className="p-6 space-y-5">
            <div className="flex items-start gap-4">
              <div className="bg-amber-100 p-3 rounded-xl">
                <AlertCircle className="text-amber-600" size={26} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-amber-900">Collection non disponible</h2>
                <p className="text-amber-700 text-sm mt-1">
                  La collection <code className="bg-white border border-amber-200 px-1.5 py-0.5 rounded font-mono text-amber-800">appointments</code> n'existe pas encore dans PocketBase.
                  Exécutez le script de configuration ou créez-la manuellement.
                </p>
              </div>
            </div>

            {/* Setup command */}
            <div className="bg-slate-900 rounded-xl p-4">
              <p className="text-slate-400 text-xs mb-2 font-medium">Terminal — depuis la racine du projet</p>
              <code className="text-green-400 text-sm font-mono break-all">
                PB_EMAIL=votre@email.com PB_PASS=motdepasse node create_pb_collections.mjs
              </code>
            </div>

            {/* Fields table */}
            <div>
              <p className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-500" />
                Champs requis pour la collection <code className="font-mono bg-slate-100 px-1 rounded">appointments</code>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { name: 'title',       type: 'text',   req: true,  note: 'Titre du RDV' },
                  { name: 'date',        type: 'text',   req: true,  note: 'Date (YYYY-MM-DD)' },
                  { name: 'time',        type: 'text',   req: false, note: 'Heure (HH:mm)' },
                  { name: 'duration',    type: 'number', req: false, note: 'Durée en minutes' },
                  { name: 'clientName',  type: 'text',   req: false, note: 'Nom du client' },
                  { name: 'clientEmail', type: 'email',  req: false, note: 'Email du client' },
                  { name: 'clientPhone', type: 'text',   req: false, note: 'Téléphone' },
                  { name: 'type',        type: 'select', req: false, note: 'Visite, Signature, etc.' },
                  { name: 'status',      type: 'select', req: false, note: 'Planifié, Confirmé…' },
                  { name: 'notes',       type: 'text',   req: false, note: 'Notes libres' },
                  { name: 'agentId',     type: 'text',   req: false, note: 'ID de l\'agent' },
                  { name: 'description', type: 'text',   req: false, note: 'Description' },
                ].map(f => (
                  <div key={f.name} className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                    <code className="font-mono text-xs text-slate-800 font-semibold flex-1">{f.name}</code>
                    <span className="text-xs text-slate-400 bg-slate-100 px-1.5 rounded">{f.type}</span>
                    {f.req && <span className="text-xs text-red-600 font-medium">requis</span>}
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded-lg bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white text-sm font-medium transition-colors"
            >
              Réessayer après création de la collection
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-[1400px] mx-auto space-y-6">
      <Helmet><title>Calendrier | SuperAdmin</title></Helmet>

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 flex items-center gap-3">
            <CalendarDays className="text-[#C8A96E]" size={30} />
            Calendrier des rendez-vous
          </h1>
          <p className="text-slate-500 text-sm mt-1">Gérez vos réunions et consultations avec les clients.</p>
        </div>
        <Button
          onClick={() => openNewForm(selectedDay)}
          className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white gap-2 self-start md:self-auto"
        >
          <Plus size={16} /> Nouveau RDV
        </Button>
      </div>

      {/* ── Filter bar ── */}
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-sm text-slate-500 font-medium mr-1">Filtrer :</span>
        {['all', ...APPOINTMENT_TYPES].map(t => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              filterType === t
                ? 'bg-[#8B1A1A] text-white border-[#8B1A1A]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-[#8B1A1A] hover:text-[#8B1A1A]'
            }`}
          >
            {t === 'all' ? 'Tous les types' : t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
        {/* ── Calendar ── */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(m => subMonths(m, 1))}>
                  <ChevronLeft size={18} />
                </Button>
                <h2 className="text-lg font-bold text-slate-900 capitalize min-w-[200px] text-center">
                  {format(currentMonth, 'MMMM yyyy', { locale: fr })}
                </h2>
                <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(m => addMonths(m, 1))}>
                  <ChevronRight size={18} />
                </Button>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setCurrentMonth(new Date()); setSelectedDay(new Date()); }}
                className="text-xs"
              >
                Aujourd'hui
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {/* Day headers */}
            <div className="grid grid-cols-7 mb-1">
              {DAYS_OF_WEEK.map(d => (
                <div key={d} className="text-center text-xs font-semibold text-slate-500 py-2">{d}</div>
              ))}
            </div>

            {/* Day cells */}
            {loading ? (
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: 35 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map(day => {
                  const key = format(day, 'yyyy-MM-dd');
                  const dayAppts = (appointmentsByDate[key] ?? []).filter(
                    a => filterType === 'all' || a.type === filterType
                  );
                  const isCurrentMonth = isSameMonth(day, currentMonth);
                  const isTodayDay = isToday(day);
                  const isSelected = isSameDay(day, selectedDay);

                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedDay(day)}
                      className={`min-h-[64px] rounded-lg p-1.5 text-left transition-all border ${
                        isSelected
                          ? 'border-[#8B1A1A] bg-[#8B1A1A]/5'
                          : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
                      } ${!isCurrentMonth ? 'opacity-30' : ''}`}
                    >
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold mb-1 ${
                        isTodayDay
                          ? 'bg-[#8B1A1A] text-white'
                          : isSelected
                          ? 'text-[#8B1A1A]'
                          : 'text-slate-700'
                      }`}>
                        {format(day, 'd')}
                      </span>
                      <div className="flex flex-wrap gap-0.5">
                        {dayAppts.slice(0, 4).map((a, i) => (
                          <AppointmentDot key={i} type={a.type} />
                        ))}
                        {dayAppts.length > 4 && (
                          <span className="text-[9px] text-slate-500 font-medium">+{dayAppts.length - 4}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Legend */}
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-3">
              {APPOINTMENT_TYPES.map(t => (
                <div key={t} className="flex items-center gap-1.5">
                  <AppointmentDot type={t} />
                  <span className="text-xs text-slate-500">{t}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Side panel ── */}
        <Card className="border-slate-200 shadow-sm h-fit">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-bold text-slate-900">
                {format(selectedDay, 'EEEE d MMMM yyyy', { locale: fr })}
              </CardTitle>
              <Button
                size="sm"
                onClick={() => openNewForm(selectedDay)}
                className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white h-7 px-2 text-xs gap-1"
              >
                <Plus size={12} /> RDV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full rounded-lg" />
                <Skeleton className="h-24 w-full rounded-lg" />
              </div>
            ) : dayAppointments.length === 0 ? (
              <div className="py-10 text-center flex flex-col items-center gap-2">
                <CalendarDays className="text-slate-300" size={36} />
                <p className="text-slate-400 text-sm">Aucun rendez-vous ce jour</p>
                <Button variant="outline" size="sm" className="mt-1 text-xs" onClick={() => openNewForm(selectedDay)}>
                  <Plus size={12} className="mr-1" /> Ajouter un RDV
                </Button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {dayAppointments
                  .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
                  .map(appt => (
                    <AppointmentCard
                      key={appt.id}
                      appt={appt}
                      onEdit={() => openEditForm(appt)}
                      onDelete={() => handleDelete(appt.id)}
                      onStatusChange={(s) => handleStatusUpdate(appt, s)}
                      deleting={deletingId === appt.id}
                    />
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Form Modal ── */}
      <Dialog open={isFormOpen} onOpenChange={v => { if (!saving) setIsFormOpen(v); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <CalendarDays className="text-[#C8A96E]" size={20} />
              {editingAppt ? 'Modifier le rendez-vous' : 'Nouveau rendez-vous'}
            </DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
            {/* Title */}
            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="appt-title">Titre <span className="text-red-500">*</span></Label>
              <Input
                id="appt-title"
                value={formData.title}
                onChange={e => handleField('title', e.target.value)}
                placeholder="Ex: Visite parcelle Lot 12"
              />
            </div>

            {/* Client Name */}
            <div className="space-y-1.5">
              <Label htmlFor="appt-client-name">Nom du client <span className="text-red-500">*</span></Label>
              <Input
                id="appt-client-name"
                value={formData.clientName}
                onChange={e => handleField('clientName', e.target.value)}
                placeholder="Prénom Nom"
              />
            </div>

            {/* Client Email */}
            <div className="space-y-1.5">
              <Label htmlFor="appt-client-email">Email du client</Label>
              <Input
                id="appt-client-email"
                type="email"
                value={formData.clientEmail}
                onChange={e => handleField('clientEmail', e.target.value)}
                placeholder="client@example.com"
              />
            </div>

            {/* Date */}
            <div className="space-y-1.5">
              <Label htmlFor="appt-date">Date <span className="text-red-500">*</span></Label>
              <Input
                id="appt-date"
                type="date"
                value={formData.date}
                onChange={e => handleField('date', e.target.value)}
              />
            </div>

            {/* Time */}
            <div className="space-y-1.5">
              <Label htmlFor="appt-time">Heure</Label>
              <Input
                id="appt-time"
                type="time"
                value={formData.time}
                onChange={e => handleField('time', e.target.value)}
              />
            </div>

            {/* Duration */}
            <div className="space-y-1.5">
              <Label>Durée</Label>
              <Select value={String(formData.duration)} onValueChange={v => handleField('duration', Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DURATION_OPTIONS.map(d => (
                    <SelectItem key={d} value={String(d)}>{d} minutes</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Type */}
            <div className="space-y-1.5">
              <Label>Type de rendez-vous</Label>
              <Select value={formData.type} onValueChange={v => handleField('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {APPOINTMENT_TYPES.map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Status (only in edit mode) */}
            {editingAppt && (
              <div className="space-y-1.5">
                <Label>Statut</Label>
                <Select value={formData.status} onValueChange={v => handleField('status', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {APPOINTMENT_STATUSES.map(s => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Description */}
            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="appt-desc">Description</Label>
              <Textarea
                id="appt-desc"
                rows={2}
                value={formData.description}
                onChange={e => handleField('description', e.target.value)}
                placeholder="Objet détaillé du rendez-vous..."
              />
            </div>

            {/* Notes */}
            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="appt-notes">Notes internes</Label>
              <Textarea
                id="appt-notes"
                rows={2}
                value={formData.notes}
                onChange={e => handleField('notes', e.target.value)}
                placeholder="Notes visibles uniquement par l'administration..."
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsFormOpen(false)} disabled={saving}>
              Annuler
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-[#8B1A1A] hover:bg-[#8B1A1A]/90 text-white"
            >
              {saving ? <Loader2 size={16} className="animate-spin mr-2" /> : null}
              {editingAppt ? 'Enregistrer' : 'Créer le RDV'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ── Appointment Card ───────────────────────────────────────────────────────────

function AppointmentCard({ appt, onEdit, onDelete, onStatusChange, deleting }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm space-y-2">
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900 text-sm truncate">{appt.title}</p>
          <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-500">
            <Clock size={11} />
            <span>{appt.time ?? '—'}</span>
            {appt.duration && <span>· {appt.duration} min</span>}
          </div>
        </div>
        <div className="flex gap-1 shrink-0">
          <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400 hover:text-[#8B1A1A]" onClick={onEdit}>
            <Pencil size={12} />
          </Button>
          <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400 hover:text-red-600" onClick={onDelete} disabled={deleting}>
            {deleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
          </Button>
        </div>
      </div>

      {/* Client */}
      <div className="flex items-center gap-1.5 text-xs text-slate-600">
        <User size={11} className="shrink-0" />
        <span className="truncate">{appt.clientName || '—'}</span>
      </div>
      {appt.clientEmail && (
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Mail size={11} className="shrink-0" />
          <span className="truncate">{appt.clientEmail}</span>
        </div>
      )}

      {/* Badges */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        <TypeBadge type={appt.type} />
        <StatusBadge status={appt.status} />
      </div>

      {/* Quick status actions */}
      <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-100">
        {APPOINTMENT_STATUSES.filter(s => s !== appt.status).map(s => (
          <button
            key={s}
            onClick={() => onStatusChange(s)}
            className="text-[10px] text-slate-400 hover:text-[#8B1A1A] underline underline-offset-2"
          >
            → {s}
          </button>
        ))}
      </div>

      {/* Notes preview */}
      {appt.notes && (
        <p className="text-xs text-slate-400 italic truncate border-t border-slate-100 pt-1">{appt.notes}</p>
      )}
    </div>
  );
}

export default SuperAdminCalendarPage;
