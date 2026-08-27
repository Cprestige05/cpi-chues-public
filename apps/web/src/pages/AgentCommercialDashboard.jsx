
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/contexts/AuthContext.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { toast } from 'sonner';
import {
  BarChart3,
  Users,
  Building2,
  Wallet,
  Search,
  Calendar as CalendarIcon,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  FileText,
  TrendingUp,
  LayoutDashboard,
  Filter,
  Plus,
  X,
  Loader2,
  MapPin,
  Home,
  Phone,
  Mail,
  User,
  BadgeDollarSign,
  History,
} from 'lucide-react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { fr } from 'date-fns/locale';

import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

// ── Animation variants ────────────────────────────────────────────────────────

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const fadeTab = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

const tableRowVariant = {
  hidden: { opacity: 0, x: -16 },
  visible: (i = 0) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  }),
};

// ── Animated counter hook ─────────────────────────────────────────────────────

function useAnimatedCounter(target, duration = 1200, inView = true) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (target === 0) { setValue(0); return; }
    const steps = 50;
    const stepTime = duration / steps;
    let current = 0;
    const increment = target / steps;
    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setValue(target);
        clearInterval(timer);
      } else {
        setValue(Math.floor(current));
      }
    }, stepTime);
    return () => clearInterval(timer);
  }, [target, duration, inView]);

  return value;
}

// ── Animated progress bar ─────────────────────────────────────────────────────

const AnimatedProgressBar = ({ value, color = '#1400FF', label, showPercent = true }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-30px' });
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (inView) {
      const t = setTimeout(() => setWidth(Math.min(100, Math.max(0, value))), 80);
      return () => clearTimeout(t);
    }
  }, [inView, value]);

  return (
    <div ref={ref} className="space-y-1">
      {label && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{label}</span>
          {showPercent && <span className="font-medium">{value}%</span>}
        </div>
      )}
      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${width}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};

// ── Animated commission number ────────────────────────────────────────────────

const BigAnimatedNumber = ({ value, suffix = '' }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const displayed = useAnimatedCounter(value, 1400, inView);

  return (
    <span ref={ref}>
      {displayed.toLocaleString('fr-SN')}{suffix}
    </span>
  );
};

// ── Animated status badge ─────────────────────────────────────────────────────

const AnimatedBadge = ({ children, className }) => (
  <motion.span
    initial={{ scale: 0.8, opacity: 0 }}
    animate={{ scale: 1, opacity: 1 }}
    transition={{ type: 'spring', stiffness: 320, damping: 18 }}
    className="inline-flex"
  >
    <Badge className={className}>{children}</Badge>
  </motion.span>
);

// ── Empty state placeholder ───────────────────────────────────────────────────

const AnimatedEmptyState = ({ icon: Icon = BarChart3, message }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    className="h-full flex flex-col items-center justify-center text-muted-foreground gap-4 py-16"
  >
    <motion.div
      animate={{ y: [0, -8, 0] }}
      transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
    >
      <Icon size={48} className="opacity-20" />
    </motion.div>
    <p className="text-sm text-center max-w-xs">{message}</p>
  </motion.div>
);

// ── Main component ────────────────────────────────────────────────────────────

const AgentCommercialDashboard = () => {
  const { currentUser } = useAuth();

  const [reservations, setReservations] = useState([]);
  const [usersMap, setUsersMap] = useState({});
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [programFilter, setProgramFilter] = useState('all');

  // Detail modal
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  // New reservation modal
  const [showNewForm, setShowNewForm] = useState(false);
  const [biens, setBiens] = useState([]);
  const [loadingBiens, setLoadingBiens] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newForm, setNewForm] = useState({
    client_nom: '',
    client_prenom: '',
    client_email: '',
    client_phone: '',
    bien_id: '',
    notes: '',
  });

  // ── Commission state ──────────────────────────────────────────────────
  const [commissions, setCommissions] = useState([]);
  const [loadingCommissions, setLoadingCommissions] = useState(false);

  // Active tab (controlled for AnimatePresence)
  const [activeTab, setActiveTab] = useState('list');

  const fetchCommissions = async () => {
    if (!currentUser?.id) return;
    setLoadingCommissions(true);
    try {
      const data = await pb.collection('commissions').getFullList({
        filter: `agent_id = "${currentUser.id}"`,
        expand: 'registration_id',
        sort: '-created',
        $autoCancel: false,
      });
      setCommissions(data);
    } catch (err) {
      console.warn('Commissions collection not found or no data:', err?.message);
      setCommissions([]);
    } finally {
      setLoadingCommissions(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const resData = await pb.collection('reservations_temporaires').getFullList({
        filter: `agent_commercial_id = "${currentUser.id}"`,
        expand: 'bien_id,bien_id.programId',
        sort: '-created',
        $autoCancel: false
      });
      setReservations(resData);

      const userIds = [...new Set(resData.map(r => r.user_id).filter(Boolean))];
      if (userIds.length > 0) {
        const usersData = await pb.collection('users').getFullList({
          filter: userIds.map(id => `id = "${id}"`).join(' || '),
          $autoCancel: false
        });
        const uMap = {};
        usersData.forEach(u => {
          uMap[u.id] = u.name || u.email || 'Client inconnu';
        });
        setUsersMap(uMap);
      }
    } catch (error) {
      console.error("Erreur lors du chargement des données:", error);
      toast.error("Impossible de charger vos données.");
    } finally {
      setLoading(false);
    }
  };

  const fetchBiens = async () => {
    setLoadingBiens(true);
    try {
      const data = await pb.collection('biens').getFullList({
        filter: 'statut = "disponible"',
        expand: 'programId',
        sort: 'numero_lot',
        $autoCancel: false,
      });
      setBiens(data);
    } catch (err) {
      toast.error("Impossible de charger les lots disponibles.");
    } finally {
      setLoadingBiens(false);
    }
  };

  useEffect(() => {
    if (currentUser?.id) {
      fetchData();
      fetchCommissions();
    }
  }, [currentUser?.id]);

  const handleOpenNewForm = () => {
    fetchBiens();
    setNewForm({ client_nom: '', client_prenom: '', client_email: '', client_phone: '', bien_id: '', notes: '' });
    setShowNewForm(true);
  };

  const handleSubmitReservation = async (e) => {
    e.preventDefault();
    if (!newForm.bien_id) { toast.error("Veuillez sélectionner un lot."); return; }
    if (!newForm.client_nom.trim() || !newForm.client_prenom.trim()) { toast.error("Nom et prénom requis."); return; }

    setSubmitting(true);
    try {
      const selectedBien = biens.find(b => b.id === newForm.bien_id);
      // La création de la réservation par un agent déclenche un hook serveur qui passe le
      // lot en "reserve" (l'update direct de `biens` est réservé admin). Synchro /parcelles
      // immédiate via l'abonnement realtime.
      await pb.collection('reservations_temporaires').create({
        agent_commercial_id: currentUser.id,
        bien_id: newForm.bien_id,
        prix_total: selectedBien?.prix || 0,
        status: 'en_attente',
        date_reservation: new Date().toISOString(),
        date_expiration: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
        notes: newForm.notes,
        client_nom: newForm.client_nom,
        client_prenom: newForm.client_prenom,
        client_email: newForm.client_email,
        client_phone: newForm.client_phone,
      }, { $autoCancel: false });
      toast.success("Réservation créée — le lot est passé en « réservé ».");
      setShowNewForm(false);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error("Impossible de créer la réservation. Vérifiez les informations.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewDetail = (res) => {
    setSelectedReservation(res);
    setShowDetail(true);
  };

  // Derived stats
  const stats = useMemo(() => {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonthEnd = endOfMonth(now);

    let pending = 0, confirmed = 0, monthlyCount = 0, monthlySales = 0, monthlyRevenue = 0;

    reservations.forEach(res => {
      const resDate = parseISO(res.date_reservation);
      const isCurrentMonth = isWithinInterval(resDate, { start: currentMonthStart, end: currentMonthEnd });

      if (res.status === 'en_attente') pending++;
      if (res.status === 'confirmee') confirmed++;

      if (isCurrentMonth) {
        monthlyCount++;
        if (res.status === 'confirmee') {
          monthlySales++;
          monthlyRevenue += (res.prix_total || 0);
        }
      }
    });

    return {
      pending, confirmed, monthlyCount, monthlySales, monthlyRevenue,
      conversionRate: monthlyCount > 0 ? Math.round((monthlySales / monthlyCount) * 100) : 0,
    };
  }, [reservations]);

  const chartData = useMemo(() => {
    const grouped = {};
    reservations.forEach(res => {
      if (res.status !== 'confirmee') return;
      const monthKey = format(parseISO(res.date_reservation), 'MMM yyyy', { locale: fr });
      if (!grouped[monthKey]) grouped[monthKey] = { name: monthKey, ventes: 0, revenu: 0 };
      grouped[monthKey].ventes += 1;
      grouped[monthKey].revenu += (res.prix_total || 0);
    });
    return Object.values(grouped).slice(0, 6).reverse();
  }, [reservations]);

  // ── Commission derived data ───────────────────────────────────────────
  const commissionStats = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd   = endOfMonth(now);
    let totalAllTime = 0;
    let totalThisMonth = 0;
    commissions.forEach(c => {
      const amount = c.montant || c.amount || 0;
      totalAllTime += amount;
      try {
        const d = parseISO(c.created);
        if (isWithinInterval(d, { start: monthStart, end: monthEnd })) {
          totalThisMonth += amount;
        }
      } catch { /* ignore */ }
    });
    return { totalAllTime, totalThisMonth };
  }, [commissions]);

  const commissionChartData = useMemo(() => {
    const grouped = {};
    commissions.forEach(c => {
      if (!c.created) return;
      try {
        const monthKey = format(parseISO(c.created), 'MMM yyyy', { locale: fr });
        if (!grouped[monthKey]) grouped[monthKey] = { name: monthKey, montant: 0 };
        grouped[monthKey].montant += (c.montant || c.amount || 0);
      } catch { /* ignore */ }
    });
    return Object.values(grouped).slice(-6).reverse();
  }, [commissions]);

  const getCommissionStatusBadge = (status) => {
    switch (status) {
      case 'payee':
      case 'Payée':
        return (
          <motion.span initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="inline-flex">
            <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 transition-colors duration-300">Payée</Badge>
          </motion.span>
        );
      case 'validee':
      case 'Validée':
        return (
          <motion.span initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="inline-flex">
            <Badge className="bg-blue-100 text-blue-700 border-blue-200 transition-colors duration-300">Validée</Badge>
          </motion.span>
        );
      default:
        return (
          <motion.span initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="inline-flex">
            <Badge className="bg-amber-100 text-amber-700 border-amber-200 transition-colors duration-300">En attente</Badge>
          </motion.span>
        );
    }
  };

  const filteredReservations = useMemo(() => {
    return reservations.filter(res => {
      const clientName = (usersMap[res.user_id] || `${res.client_prenom || ''} ${res.client_nom || ''}`).toLowerCase();
      const progName = res.expand?.bien_id?.expand?.programId?.title?.toLowerCase() || '';
      const searchMatch = clientName.includes(searchTerm.toLowerCase()) || progName.includes(searchTerm.toLowerCase());
      const statusMatch = statusFilter === 'all' || res.status === statusFilter;
      const pId = res.expand?.bien_id?.programId;
      const progMatch = programFilter === 'all' || pId === programFilter;
      return searchMatch && statusMatch && progMatch;
    });
  }, [reservations, searchTerm, statusFilter, programFilter, usersMap]);

  const programOptions = useMemo(() => {
    const progs = new Map();
    reservations.forEach(res => {
      const p = res.expand?.bien_id?.expand?.programId;
      if (p) progs.set(p.id, p.title);
    });
    return Array.from(progs.entries()).map(([id, title]) => ({ id, title }));
  }, [reservations]);

  const handleUpdateStatus = async (id, newStatus) => {
    if (newStatus === 'annulee' && !window.confirm('Annuler cette réservation ? Le lot redeviendra disponible. Cette action est irréversible.')) return;
    try {
      await pb.collection('reservations_temporaires').update(id, { status: newStatus }, { $autoCancel: false });
      toast.success(`Statut mis à jour : ${newStatus}`);
      if (showDetail) {
        setSelectedReservation(prev => prev ? { ...prev, status: newStatus } : prev);
      }
      fetchData();
    } catch (error) {
      toast.error("Impossible de mettre à jour le statut.");
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'confirmee': return (
        <motion.span initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="inline-flex">
          <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-200 transition-colors duration-300">Confirmée</Badge>
        </motion.span>
      );
      case 'en_attente': return (
        <motion.span initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="inline-flex">
          <Badge className="bg-amber-500/10 text-amber-700 border-amber-200 transition-colors duration-300">En attente</Badge>
        </motion.span>
      );
      case 'expiree': return (
        <motion.span initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="inline-flex">
          <Badge className="bg-slate-500/10 text-slate-700 border-slate-200 transition-colors duration-300">Expirée</Badge>
        </motion.span>
      );
      case 'annulee': return (
        <motion.span initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="inline-flex">
          <Badge variant="destructive" className="bg-red-500/10 text-red-700 border-red-200 transition-colors duration-300">Annulée</Badge>
        </motion.span>
      );
      default: return (
        <Badge variant="outline">{status}</Badge>
      );
    }
  };

  const getClientName = (res) => {
    if (usersMap[res.user_id]) return usersMap[res.user_id];
    if (res.client_prenom || res.client_nom) return `${res.client_prenom || ''} ${res.client_nom || ''}`.trim();
    return 'Client Inconnu';
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F5]">
      <Helmet>
        <title>Tableau de bord Agent | CPI Immobilier</title>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* ── Animated header ── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8"
        >
          <div>
            <h1 className="text-3xl font-display font-bold text-[#280500] mb-2 flex items-center gap-3">
              <LayoutDashboard className="text-[#1400FF]" size={32} />
              Espace Agent Commercial
            </h1>
            <p className="text-muted-foreground">
              Bonjour, <span className="font-semibold text-foreground">{currentUser?.name || 'Agent'}</span>. Voici vos performances du mois.
            </p>
          </div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-3"
          >
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-black/5">
              <CalendarIcon size={18} className="text-[#D38918]" />
              <span className="font-medium text-sm text-foreground capitalize">
                {format(new Date(), 'MMMM yyyy', { locale: fr })}
              </span>
            </div>
            <Button onClick={handleOpenNewForm} className="bg-[#1400FF] hover:bg-[#1400FF]/90 text-white gap-2">
              <Plus size={16} /> Nouvelle réservation
            </Button>
          </motion.div>
        </motion.div>

        {/* ── Animated commission banner ── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-2xl mb-8 overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #1400FF 0%, #0C00A8 55%, #3A0E14 100%)' }}
        >
          <div className="px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <p className="text-white/70 text-sm mb-1 uppercase tracking-widest font-medium">
                Total Commissions
              </p>
              <div className="text-4xl sm:text-5xl font-bold text-[#D38918] font-display">
                {loadingCommissions ? (
                  <span className="text-3xl opacity-50">—</span>
                ) : (
                  <BigAnimatedNumber value={commissionStats.totalAllTime} />
                )}
                <span className="text-xl font-normal text-[#D38918]/80 ml-2">XOF</span>
              </div>
            </div>
            <div className="flex items-center gap-6 bg-white/10 rounded-xl px-6 py-4 backdrop-blur-sm">
              <div className="text-center">
                <p className="text-white/60 text-xs mb-1">Ce mois</p>
                <p className="text-xl font-bold text-white">
                  {loadingCommissions ? '—' : commissionStats.totalThisMonth.toLocaleString('fr-SN')}
                  <span className="text-xs font-normal ml-1 text-white/70">XOF</span>
                </p>
              </div>
              <div className="w-px h-10 bg-white/20" />
              <div className="text-center">
                <p className="text-white/60 text-xs mb-1">Conversion</p>
                <p className="text-xl font-bold text-[#D38918]">{stats.conversionRate}%</p>
              </div>
            </div>
          </div>
          {/* animated progress bar showing conversion */}
          <div className="px-8 pb-5">
            <AnimatedProgressBar value={stats.conversionRate} color="#D38918" showPercent={false} />
          </div>
        </motion.div>

        {/* ── KPI Cards ── */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          {/* Réservations du mois */}
          <motion.div variants={fadeUp} custom={0}>
            <Card className="border-none shadow-sm bg-white h-full">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Réservations du mois</p>
                    <h3 className="text-3xl font-bold text-[#280500]">{stats.monthlyCount}</h3>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                    <FileText size={24} />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock size={14} className="text-amber-500" />
                  <span>{stats.pending} en attente au total</span>
                </div>
                <div className="mt-3">
                  <AnimatedProgressBar
                    value={stats.monthlyCount > 0 ? Math.round((stats.monthlyCount / (stats.monthlyCount + stats.pending + 1)) * 100) : 0}
                    color="#3b82f6"
                    showPercent={false}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Ventes confirmées */}
          <motion.div variants={fadeUp} custom={1}>
            <Card className="border-none shadow-sm bg-white h-full">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Ventes confirmées (Mois)</p>
                    <h3 className="text-3xl font-bold text-emerald-600">{stats.monthlySales}</h3>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                    <CheckCircle2 size={24} />
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Building2 size={14} className="text-emerald-500" />
                  <span>{stats.confirmed} ventes au total</span>
                </div>
                <div className="mt-3">
                  <AnimatedProgressBar
                    value={stats.confirmed > 0 ? Math.min(100, Math.round((stats.monthlySales / stats.confirmed) * 100)) : 0}
                    color="#10b981"
                    showPercent={false}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Taux de conversion */}
          <motion.div variants={fadeUp} custom={2}>
            <Card className="border-none shadow-sm bg-white h-full">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Taux de conversion</p>
                    <h3 className="text-3xl font-bold text-[#1400FF]">{stats.conversionRate}%</h3>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-[#1400FF]/10 flex items-center justify-center text-[#1400FF]">
                    <TrendingUp size={24} />
                  </div>
                </div>
                <div className="text-sm text-muted-foreground mb-3">Sur les réservations de ce mois</div>
                <AnimatedProgressBar value={stats.conversionRate} color="#1400FF" showPercent={false} />
              </CardContent>
            </Card>
          </motion.div>

          {/* CA mensuel */}
          <motion.div variants={fadeUp} custom={3}>
            <Card className="border-none shadow-sm bg-[#1400FF] text-white h-full">
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-sm font-medium text-white/80 mb-1">Chiffre d'affaires (Mois)</p>
                    <h3 className="text-2xl lg:text-3xl font-bold font-display tracking-tight text-[#D38918]">
                      {stats.monthlyRevenue.toLocaleString('fr-SN')} <span className="text-lg">XOF</span>
                    </h3>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-[#D38918]">
                    <Wallet size={24} />
                  </div>
                </div>
                <div className="text-sm text-white/70">Généré par vos ventes confirmées</div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* ── Tabs with AnimatePresence ── */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-white border border-border/50 p-1 w-full max-w-lg grid grid-cols-3">
            <TabsTrigger value="list" className="rounded-lg data-[state=active]:bg-[#F8F7F5] data-[state=active]:text-[#1400FF] data-[state=active]:shadow-sm">
              Liste des Réservations
            </TabsTrigger>
            <TabsTrigger value="stats" className="rounded-lg data-[state=active]:bg-[#F8F7F5] data-[state=active]:text-[#1400FF] data-[state=active]:shadow-sm">
              Statistiques
            </TabsTrigger>
            <TabsTrigger value="commissions" className="rounded-lg data-[state=active]:bg-[#F8F7F5] data-[state=active]:text-[#1400FF] data-[state=active]:shadow-sm">
              Commissions
            </TabsTrigger>
          </TabsList>

          <AnimatePresence mode="wait">
            {activeTab === 'list' && (
              <motion.div key="list" variants={fadeTab} initial="hidden" animate="visible" exit="exit">
                <TabsContent value="list" forceMount className="m-0">
                  <Card className="border-none shadow-sm overflow-hidden bg-white">
                    <div className="p-6 border-b border-border flex flex-col lg:flex-row gap-4 justify-between items-center bg-white">
                      <div className="relative w-full lg:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <Input
                          placeholder="Rechercher un client ou programme..."
                          className="pl-10 bg-muted/30 border-border"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Filter size={16} />
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                          <SelectTrigger className="w-[160px] bg-muted/30 border-border">
                            <SelectValue placeholder="Statut" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Tous les statuts</SelectItem>
                            <SelectItem value="en_attente">En attente</SelectItem>
                            <SelectItem value="confirmee">Confirmée</SelectItem>
                            <SelectItem value="expiree">Expirée</SelectItem>
                            <SelectItem value="annulee">Annulée</SelectItem>
                          </SelectContent>
                        </Select>

                        <Select value={programFilter} onValueChange={setProgramFilter}>
                          <SelectTrigger className="w-[180px] bg-muted/30 border-border">
                            <SelectValue placeholder="Programme" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Tous les programmes</SelectItem>
                            {programOptions.map(p => (
                              <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow>
                            <TableHead>Client</TableHead>
                            <TableHead>Programme</TableHead>
                            <TableHead>Lot / Type</TableHead>
                            <TableHead>Prix Total</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Statut</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {loading ? (
                            <TableRow>
                              <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                                Chargement de vos réservations...
                              </TableCell>
                            </TableRow>
                          ) : filteredReservations.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={7} className="h-48 text-center">
                                <AnimatedEmptyState
                                  icon={FileText}
                                  message="Aucune réservation trouvée pour ces critères."
                                />
                              </TableCell>
                            </TableRow>
                          ) : (
                            filteredReservations.map((res, i) => {
                              const progTitle = res.expand?.bien_id?.expand?.programId?.title || 'Programme inconnu';
                              const lotType = res.expand?.bien_id?.typologie || res.expand?.bien_id?.type || 'Parcelle';
                              const lotNum = res.expand?.bien_id?.numero_lot || 'N/A';
                              const clientName = getClientName(res);

                              return (
                                <motion.tr
                                  key={res.id}
                                  custom={i}
                                  variants={tableRowVariant}
                                  initial="hidden"
                                  animate="visible"
                                  className="hover:bg-muted/10 transition-colors border-b border-border/50"
                                >
                                  <TableCell className="font-medium">
                                    <div className="flex items-center gap-2">
                                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                                        {clientName[0]?.toUpperCase() || 'C'}
                                      </div>
                                      <span className="truncate max-w-[150px]">{clientName}</span>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-muted-foreground">{progTitle}</TableCell>
                                  <TableCell>
                                    <div className="flex flex-col">
                                      <span className="text-sm font-medium">Lot {lotNum}</span>
                                      <span className="text-xs text-muted-foreground">{lotType}</span>
                                    </div>
                                  </TableCell>
                                  <TableCell className="font-medium whitespace-nowrap">
                                    {(res.prix_total || 0).toLocaleString('fr-SN')} XOF
                                  </TableCell>
                                  <TableCell className="text-muted-foreground text-sm">
                                    {format(parseISO(res.date_reservation), 'dd MMM yyyy HH:mm', { locale: fr })}
                                  </TableCell>
                                  <TableCell>{getStatusBadge(res.status)}</TableCell>
                                  <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-2">
                                      {res.status === 'en_attente' && (
                                        <>
                                          <Button
                                            variant="outline" size="sm"
                                            className="h-8 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                            onClick={() => handleUpdateStatus(res.id, 'confirmee')}
                                            title="Confirmer"
                                          >
                                            <CheckCircle2 size={16} />
                                          </Button>
                                          <Button
                                            variant="outline" size="sm"
                                            className="h-8 border-red-200 text-red-700 hover:bg-red-50"
                                            onClick={() => handleUpdateStatus(res.id, 'annulee')}
                                            title="Annuler"
                                          >
                                            <XCircle size={16} />
                                          </Button>
                                        </>
                                      )}
                                      <Button
                                        variant="ghost" size="sm"
                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-[#1400FF]"
                                        onClick={() => handleViewDetail(res)}
                                        title="Voir le détail"
                                      >
                                        <Eye size={16} />
                                      </Button>
                                    </div>
                                  </TableCell>
                                </motion.tr>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </Card>
                </TabsContent>
              </motion.div>
            )}

            {activeTab === 'stats' && (
              <motion.div key="stats" variants={fadeTab} initial="hidden" animate="visible" exit="exit">
                <TabsContent value="stats" forceMount className="m-0">
                  <Card className="border-none shadow-sm bg-white">
                    <CardHeader className="border-b border-border mb-6">
                      <CardTitle className="text-xl text-[#280500] font-display">Évolution des Ventes Confirmées</CardTitle>
                      <CardDescription>Vos performances sur les 6 derniers mois</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-[400px] w-full">
                        {chartData.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} dy={10} />
                              <YAxis yAxisId="left" orientation="left" stroke="#1400FF" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                              <Tooltip cursor={{ fill: '#f3f4f6' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                              <Legend wrapperStyle={{ paddingTop: '20px' }} />
                              <Bar yAxisId="left" dataKey="ventes" name="Nombre de ventes" fill="#1400FF" radius={[4, 4, 0, 0]} maxBarSize={50} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <AnimatedEmptyState
                            icon={BarChart3}
                            message="Pas assez de données pour afficher le graphique."
                          />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </motion.div>
            )}

            {activeTab === 'commissions' && (
              <motion.div key="commissions" variants={fadeTab} initial="hidden" animate="visible" exit="exit">
                <TabsContent value="commissions" forceMount className="m-0 space-y-6">
                  {/* Commission KPIs */}
                  <motion.div
                    variants={staggerContainer}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-1 sm:grid-cols-2 gap-6"
                  >
                    <motion.div variants={fadeUp} custom={0}>
                      <Card className="border-none shadow-sm bg-white">
                        <CardContent className="p-6 flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-[#1400FF]/10 flex items-center justify-center text-[#1400FF]">
                            <BadgeDollarSign size={24} />
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground">Ce mois-ci</p>
                            <p className="text-2xl font-bold text-[#1400FF]">
                              {loadingCommissions ? '—' : commissionStats.totalThisMonth.toLocaleString('fr-SN')} <span className="text-sm font-normal">XOF</span>
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                    <motion.div variants={fadeUp} custom={1}>
                      <Card className="border-none shadow-sm bg-[#1400FF] text-white">
                        <CardContent className="p-6 flex items-center gap-4">
                          <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-[#D38918]">
                            <History size={24} />
                          </div>
                          <div>
                            <p className="text-sm text-white/80">Total cumulé</p>
                            <p className="text-2xl font-bold text-[#D38918]">
                              {loadingCommissions ? '—' : commissionStats.totalAllTime.toLocaleString('fr-SN')} <span className="text-sm font-normal">XOF</span>
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  </motion.div>

                  {/* Commission bar chart */}
                  <Card className="border-none shadow-sm bg-white">
                    <CardHeader className="border-b border-border">
                      <CardTitle className="text-lg text-[#280500] font-display">Commissions par mois</CardTitle>
                      <CardDescription>Évolution sur les 6 derniers mois</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-6">
                      <div className="h-[280px] w-full">
                        {commissionChartData.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={commissionChartData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} dy={10} />
                              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                              <Tooltip
                                cursor={{ fill: '#f3f4f6' }}
                                formatter={(v) => [`${Number(v).toLocaleString('fr-SN')} XOF`, 'Commission']}
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0/0.1)' }}
                              />
                              <Bar dataKey="montant" name="Commission (XOF)" fill="#D38918" radius={[4, 4, 0, 0]} maxBarSize={50} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <AnimatedEmptyState
                            icon={BarChart3}
                            message="Aucune commission enregistrée pour l'instant."
                          />
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Commission list table */}
                  <Card className="border-none shadow-sm overflow-hidden bg-white">
                    <CardHeader className="border-b border-border">
                      <CardTitle className="text-lg text-[#280500] font-display">Détail des commissions</CardTitle>
                    </CardHeader>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-muted/30">
                          <TableRow>
                            <TableHead>Dossier</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>Montant</TableHead>
                            <TableHead>Statut</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {loadingCommissions ? (
                            <TableRow>
                              <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                Chargement des commissions...
                              </TableCell>
                            </TableRow>
                          ) : commissions.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={4} className="h-40 text-center">
                                <AnimatedEmptyState
                                  icon={BadgeDollarSign}
                                  message="Aucune commission trouvée."
                                />
                              </TableCell>
                            </TableRow>
                          ) : (
                            commissions.map((c, i) => {
                              const label = c.expand?.registration_id
                                ? `${c.expand.registration_id.firstName || ''} ${c.expand.registration_id.lastName || ''}`.trim() || `Dossier #${(c.registration_id || c.id).substring(0, 6).toUpperCase()}`
                                : `Dossier #${(c.registration_id || c.id).substring(0, 6).toUpperCase()}`;
                              const amount = c.montant || c.amount || 0;
                              const dateStr = c.created
                                ? (() => { try { return format(parseISO(c.created), 'dd MMM yyyy', { locale: fr }); } catch { return '—'; } })()
                                : '—';
                              return (
                                <motion.tr
                                  key={c.id}
                                  custom={i}
                                  variants={tableRowVariant}
                                  initial="hidden"
                                  animate="visible"
                                  className="hover:bg-muted/10 transition-colors border-b border-border/50"
                                >
                                  <TableCell className="font-medium text-sm">{label}</TableCell>
                                  <TableCell className="text-muted-foreground text-sm">{dateStr}</TableCell>
                                  <TableCell className="font-bold text-[#1400FF]">{amount.toLocaleString('fr-SN')} XOF</TableCell>
                                  <TableCell>{getCommissionStatusBadge(c.status)}</TableCell>
                                </motion.tr>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </Card>
                </TabsContent>
              </motion.div>
            )}
          </AnimatePresence>
        </Tabs>
      </main>

      <Footer />

      {/* ─── Modal Détail Réservation ─── */}
      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[#280500] font-display text-xl">Détail de la Réservation</DialogTitle>
          </DialogHeader>
          {selectedReservation && (
            <div className="space-y-4 py-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Statut</span>
                {getStatusBadge(selectedReservation.status)}
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><User size={12}/> Client</p>
                  <p className="font-semibold text-sm">{getClientName(selectedReservation)}</p>
                  {selectedReservation.client_email && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Mail size={10}/> {selectedReservation.client_email}</p>
                  )}
                  {selectedReservation.client_phone && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><Phone size={10}/> {selectedReservation.client_phone}</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><Building2 size={12}/> Programme</p>
                  <p className="font-semibold text-sm">{selectedReservation.expand?.bien_id?.expand?.programId?.title || 'N/A'}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><Home size={12}/> Lot</p>
                  <p className="font-semibold text-sm">
                    Lot {selectedReservation.expand?.bien_id?.numero_lot || 'N/A'} — {selectedReservation.expand?.bien_id?.typologie || selectedReservation.expand?.bien_id?.type || 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><Wallet size={12}/> Prix Total</p>
                  <p className="font-bold text-[#1400FF]">{(selectedReservation.prix_total || 0).toLocaleString('fr-SN')} XOF</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><CalendarIcon size={12}/> Date de réservation</p>
                <p className="text-sm font-medium">{format(parseISO(selectedReservation.date_reservation), 'dd MMMM yyyy à HH:mm', { locale: fr })}</p>
              </div>
              {selectedReservation.notes && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm bg-muted/30 rounded-lg p-3">{selectedReservation.notes}</p>
                </div>
              )}
              {selectedReservation.status === 'en_attente' && (
                <>
                  <Separator />
                  <div className="flex gap-3">
                    <Button
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                      onClick={() => handleUpdateStatus(selectedReservation.id, 'confirmee')}
                    >
                      <CheckCircle2 size={16} /> Confirmer
                    </Button>
                    <Button
                      variant="outline" className="flex-1 border-red-200 text-red-700 hover:bg-red-50 gap-2"
                      onClick={() => handleUpdateStatus(selectedReservation.id, 'annulee')}
                    >
                      <XCircle size={16} /> Annuler
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Modal Nouvelle Réservation ─── */}
      <Dialog open={showNewForm} onOpenChange={setShowNewForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[#280500] font-display text-xl flex items-center gap-2">
              <Plus size={20} className="text-[#1400FF]" /> Nouvelle Réservation
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitReservation} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Prénom client *</Label>
                <Input
                  value={newForm.client_prenom}
                  onChange={e => setNewForm(f => ({...f, client_prenom: e.target.value}))}
                  placeholder="Prénom" required
                />
              </div>
              <div className="space-y-1">
                <Label>Nom client *</Label>
                <Input
                  value={newForm.client_nom}
                  onChange={e => setNewForm(f => ({...f, client_nom: e.target.value}))}
                  placeholder="Nom" required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input
                type="email" value={newForm.client_email}
                onChange={e => setNewForm(f => ({...f, client_email: e.target.value}))}
                placeholder="email@exemple.com"
              />
            </div>
            <div className="space-y-1">
              <Label>Téléphone</Label>
              <Input
                value={newForm.client_phone}
                onChange={e => setNewForm(f => ({...f, client_phone: e.target.value}))}
                placeholder="+221 7X XXX XX XX"
              />
            </div>
            <div className="space-y-1">
              <Label>Lot disponible *</Label>
              {loadingBiens ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                  <Loader2 size={16} className="animate-spin" /> Chargement des lots...
                </div>
              ) : (
                <Select value={newForm.bien_id} onValueChange={v => setNewForm(f => ({...f, bien_id: v}))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un lot" />
                  </SelectTrigger>
                  <SelectContent>
                    {biens.length === 0 ? (
                      <SelectItem value="none" disabled>Aucun lot disponible</SelectItem>
                    ) : biens.map(b => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.expand?.programId?.title || 'Programme'} — Lot {b.numero_lot} ({b.typologie || b.type}) — {(b.prix || 0).toLocaleString('fr-SN')} XOF
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <textarea
                value={newForm.notes}
                onChange={e => setNewForm(f => ({...f, notes: e.target.value}))}
                placeholder="Notes ou remarques (optionnel)..."
                className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setShowNewForm(false)}>Annuler</Button>
              <Button type="submit" className="bg-[#1400FF] hover:bg-[#1400FF]/90 text-white" disabled={submitting}>
                {submitting ? <><Loader2 size={16} className="animate-spin mr-2" /> Création...</> : 'Créer la réservation'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgentCommercialDashboard;
