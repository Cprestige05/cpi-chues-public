
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import {
  Users, ShoppingCart, HardHat,
  AlertTriangle, Loader2, RefreshCw, Shield, ChevronRight, Settings,
  CheckCircle, Clock, Activity, FileWarning, XCircle
} from 'lucide-react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import pb from '@/lib/pocketbaseClient.js';
import { logDebug, logError, logDataFetch } from '@/lib/debugUtils.js';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// Error Boundary protected SuperAdmin Components
import SuperAdminKPIBar from '@/components/SuperAdminKPIBar.jsx';
import SuperAdminBlockedDossiers from '@/components/SuperAdminBlockedDossiers.jsx';
import SuperAdminConversionFunnel from '@/components/SuperAdminConversionFunnel.jsx';
import SuperAdminMonthlyChart from '@/components/SuperAdminMonthlyChart.jsx';
import SuperAdminPropertyTypeChart from '@/components/SuperAdminPropertyTypeChart.jsx';
import SuperAdminCachePanel from '@/components/SuperAdminCachePanel.jsx';

// ── Animation variants ────────────────────────────────────────────────────────

const fadeUpVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};

const slideInLeft = {
  hidden: { opacity: 0, x: -28 },
  visible: (i = 0) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.07, duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  }),
};

const scaleIn = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

// ── Animated counter hook ─────────────────────────────────────────────────────

function useAnimatedCounter(target, duration = 900, inView = true) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (target === 0) { setValue(0); return; }
    const steps = 40;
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

// ── Pulsing live dot ──────────────────────────────────────────────────────────

const PulsingDot = ({ color = '#22c55e' }) => (
  <span className="relative flex h-2.5 w-2.5">
    <span
      className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
      style={{ backgroundColor: color }}
    />
    <span
      className="relative inline-flex rounded-full h-2.5 w-2.5"
      style={{ backgroundColor: color }}
    />
  </span>
);

// ── Animated KPI card ─────────────────────────────────────────────────────────

const KpiCard = ({ children, index, className = '' }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });

  return (
    <motion.div
      ref={ref}
      custom={index}
      variants={fadeUpVariants}
      initial="hidden"
      animate={inView ? 'visible' : 'hidden'}
      className={className}
    >
      {children}
    </motion.div>
  );
};

// ── Animated stat number ──────────────────────────────────────────────────────

const AnimatedNumber = ({ value, className = '' }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const displayed = useAnimatedCounter(value, 900, inView);

  return (
    <span ref={ref} className={className}>
      {displayed}
    </span>
  );
};

// ── Main component ────────────────────────────────────────────────────────────

const AdminDashboard = ({ superAdminMode = false }) => {
  const [stats, setStats] = useState({
    registrations: { total: 0, pending: 0, approved: 0, rejected: 0, docsMissing: 0 },
    orders: { total: 0, inProgress: 0, completed: 0 },
    updates: { total: 0, inProgress: 0, completed: 0 }
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const fetchStats = useCallback(async () => {
    logDebug('AdminDashboard', `Fetching dashboard statistics (SuperAdminMode: ${superAdminMode})`);
    setLoading(true);
    setError(null);

    try {
      const getCount = async (collection, filter = '') => {
        try {
          logDataFetch('AdminDashboard', collection, { filter });
          const res = await pb.collection(collection).getList(1, 1, { filter, $autoCancel: false });
          return res.totalItems;
        } catch (e) {
          logError('AdminDashboard', `Error fetching count for ${collection} with filter "${filter}"`, e);
          return 0;
        }
      };

      /* ── Pipeline officiel CPI/CHUES — statuts post-validation CBAO ── */
      const validStatuses = [
        'Pré-approuvé',
        'Accord CBAO',
        'Virement reçu — en vérification',
        'Contrat signé — documents déposés',
        'Signé',
        'Commande créée',
        'Construction en cours',
      ];
      const approvedFilter = validStatuses.map(s => `status = "${s}"`).join(' || ');

      const [
        regTotal, regPending, regApproved, regRejected, regDocsMissing,
        ordTotal, ordInProgress, ordCompleted,
        updTotal, updInProgress, updCompleted
      ] = await Promise.all([
        getCount('registrations'),
        getCount('registrations', 'status = "Nouveau" || status = "En traitement" || status = "Prospect" || status = "Réservation initiée" || status = "Documents manquants" || status = "Dossier complet"'),
        getCount('registrations', approvedFilter),
        getCount('registrations', 'status = "Rejeté"'),
        getCount('registrations', 'status = "En traitement" && created < "' + new Date(Date.now() - 7*24*60*60*1000).toISOString() + '"'),

        getCount('orders'),
        getCount('orders', 'status = "Commande créée" || status = "Construction en cours" || status = "EnCours"'),
        getCount('orders', 'status = "Soldee" || status_order = "completed"'),

        getCount('construction_updates'),
        getCount('construction_updates', 'progressPercent < 100'),
        getCount('construction_updates', 'progressPercent = 100 || validee_admin = true')
      ]);

      setStats({
        registrations: {
          total: regTotal,
          pending: regPending,
          approved: regApproved,
          rejected: regRejected,
          docsMissing: regDocsMissing
        },
        orders: { total: ordTotal, inProgress: ordInProgress, completed: ordCompleted },
        updates: { total: updTotal, inProgress: updInProgress, completed: updCompleted }
      });

      setLastRefresh(new Date());
      setLastUpdated(new Date());
      logDebug('AdminDashboard', 'Successfully fetched statistics', stats);
    } catch (err) {
      logError("AdminDashboard", "Critical error fetching stats", err);
      setError("Erreur lors de la récupération des statistiques. Veuillez vérifier la connexion.");
    } finally {
      setLoading(false);
    }
  }, [superAdminMode]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    let unsubReg, unsubDocs, unsubBiens;

    // Debounce 500 ms — évite les appels simultanés lors d'écritures groupées
    let debounceTimer = null;
    const debouncedFetch = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => fetchStats(), 500);
    };

    pb.collection('registrations').subscribe('*', () => {
      logDebug('AdminDashboard', 'registrations changed → refresh stats');
      debouncedFetch();
    }).then(u => { unsubReg = u; }).catch(e => {
      logError('AdminDashboard', 'Failed to subscribe to registrations', e);
    });

    pb.collection('documents_client').subscribe('*', () => {
      debouncedFetch();
    }).then(u => { unsubDocs = u; }).catch(() => {});

    // Subscription biens → "Lots disponibles" se met à jour en temps réel
    pb.collection('biens').subscribe('*', () => {
      logDebug('AdminDashboard', 'biens changed → refresh stats');
      debouncedFetch();
    }).then(u => { unsubBiens = u; }).catch(e => {
      logError('AdminDashboard', 'Failed to subscribe to biens', e);
    });

    return () => {
      clearTimeout(debounceTimer);
      if (unsubReg)   unsubReg();   else pb.collection('registrations').unsubscribe('*').catch(() => {});
      if (unsubDocs)  unsubDocs();  else pb.collection('documents_client').unsubscribe('*').catch(() => {});
      if (unsubBiens) unsubBiens(); else pb.collection('biens').unsubscribe('*').catch(() => {});
    };
  }, [fetchStats]);

  if (loading && stats.registrations.total === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium">Chargement des statistiques...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12 p-8">
      <Helmet>
        <title>Tableau de Bord | Administration</title>
      </Helmet>

      {/* ── Animated gradient header ── */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #8B1A1A 0%, #5a1010 50%, #3A0E14 100%)',
        }}
      >
        <div className="px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {superAdminMode && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 260, damping: 18 }}
                className="p-2.5 bg-[#C8A96E]/20 rounded-full border border-[#C8A96E]/30"
              >
                <Shield className="text-[#C8A96E]" size={24} />
              </motion.div>
            )}
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {superAdminMode ? 'Mode Super Administrateur' : 'Vue d\'ensemble'}
              </h1>
              <p className="text-white/70 text-sm mt-0.5">
                {superAdminMode
                  ? 'Accès complet à toutes les fonctionnalités et paramètres du système.'
                  : 'Indicateurs clés de performance et suivi d\'activité'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-white/60 text-xs bg-white/10 px-3 py-1.5 rounded-lg backdrop-blur-sm">
              <PulsingDot color="#C8A96E" />
              <Clock size={12} />
              <span>Mis à jour : {lastUpdated.toLocaleTimeString('fr-FR')}</span>
            </div>
            <Button
              onClick={fetchStats}
              variant="outline"
              size="sm"
              className="gap-2 bg-white/10 text-white border-white/20 hover:bg-white/20 hover:text-white backdrop-blur-sm"
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Actualiser</span>
            </Button>
          </div>
        </div>
      </motion.div>

      {/* ── Error state ── */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-xl flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} />
              <p>{error}</p>
            </div>
            <Button onClick={fetchStats} variant="outline" size="sm" className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground">
              Réessayer
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── SuperAdmin Exclusive Sections ── */}
      {superAdminMode && (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-8 mb-12"
        >
          <motion.div variants={scaleIn}>
            {SuperAdminKPIBar && <SuperAdminKPIBar />}
          </motion.div>

          <motion.div variants={scaleIn} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {SuperAdminBlockedDossiers && <SuperAdminBlockedDossiers />}
            {SuperAdminConversionFunnel && <SuperAdminConversionFunnel />}
          </motion.div>

          <motion.div variants={scaleIn} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {SuperAdminMonthlyChart && <SuperAdminMonthlyChart />}
            {SuperAdminPropertyTypeChart && <SuperAdminPropertyTypeChart />}
          </motion.div>

          <motion.div variants={scaleIn}>
            <SuperAdminCachePanel onRefreshDashboard={fetchStats} />
          </motion.div>

          <motion.div variants={fadeUpVariants} className="border-t border-border pt-8">
            <h2 className="text-xl font-bold text-foreground mb-6">Statistiques Opérationnelles</h2>
          </motion.div>
        </motion.div>
      )}

      {/* ── KPI cards grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Registrations */}
        <KpiCard index={0}>
          <Card className="shadow-sm border-border hover:shadow-md transition-shadow h-full">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold text-foreground">Inscriptions</CardTitle>
              <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><Users size={20} /></div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground mb-4">
                <AnimatedNumber value={stats.registrations.total} />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <PulsingDot color="#f59e0b" />
                    <Clock size={13}/> En attente
                  </span>
                  <span className="font-medium">{stats.registrations.pending}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground flex items-center gap-1"><CheckCircle size={14}/> Approuvées</span>
                  <span className="font-medium text-emerald-600">{stats.registrations.approved}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground flex items-center gap-1"><XCircle size={14}/> Rejetées</span>
                  <span className="font-medium text-destructive">{stats.registrations.rejected}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </KpiCard>

        {/* Missing Documents */}
        <KpiCard index={1}>
          <Card className="shadow-sm border-orange-200 bg-orange-50 hover:shadow-md transition-shadow h-full">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold text-orange-900">Documents manquants</CardTitle>
              <div className="p-2 bg-orange-100 text-orange-600 rounded-lg"><FileWarning size={20} /></div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-700 mb-4 flex items-center gap-2">
                <AnimatedNumber value={stats.registrations.docsMissing} />
                {stats.registrations.docsMissing > 0 && <PulsingDot color="#ea580c" />}
              </div>
              <Button asChild variant="outline" className="w-full bg-white text-orange-700 border-orange-200 hover:bg-orange-100">
                <Link to={superAdminMode ? '/superadmin/documents-manquants' : '/admin/documents'}>Voir la liste</Link>
              </Button>
            </CardContent>
          </Card>
        </KpiCard>

        {/* Orders */}
        <KpiCard index={2}>
          <Card className="shadow-sm border-border hover:shadow-md transition-shadow h-full">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold text-foreground">Commandes</CardTitle>
              <div className="p-2 bg-purple-100 text-purple-600 rounded-lg"><ShoppingCart size={20} /></div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground mb-4">
                <AnimatedNumber value={stats.orders.total} />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <PulsingDot color="#8b5cf6" />
                    <Activity size={13}/> En cours
                  </span>
                  <span className="font-medium">{stats.orders.inProgress}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground flex items-center gap-1"><CheckCircle size={14}/> Terminées</span>
                  <span className="font-medium">{stats.orders.completed}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </KpiCard>

        {/* Construction Updates */}
        <KpiCard index={3}>
          <Card className="shadow-sm border-border hover:shadow-md transition-shadow h-full">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold text-foreground">Suivi Chantier</CardTitle>
              <div className="p-2 bg-teal-100 text-teal-600 rounded-lg"><HardHat size={20} /></div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground mb-4">
                <AnimatedNumber value={stats.updates.total} />
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <PulsingDot color="#14b8a6" />
                    <Activity size={13}/> En cours
                  </span>
                  <span className="font-medium">{stats.updates.inProgress}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground flex items-center gap-1"><CheckCircle size={14}/> Validées</span>
                  <span className="font-medium">{stats.updates.completed}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </KpiCard>
      </div>

      {/* ── SuperAdmin quick-nav links ── */}
      {superAdminMode && (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8"
        >
          {[
            {
              to: '/superadmin/utilisateurs',
              icon: <Users size={20} />,
              title: 'Gérer les utilisateurs',
              desc: 'Ajouter, modifier ou supprimer des accès',
            },
            {
              to: '/superadmin/parametres',
              icon: <Settings size={20} />,
              title: 'Paramètres système',
              desc: 'Configuration globale de l\'application',
            },
          ].map((item, i) => (
            <motion.div key={item.to} custom={i} variants={slideInLeft}>
              <Link to={item.to} className="block group">
                <Card className="border-[#C8A96E]/40 hover:border-[#C8A96E] transition-all shadow-sm hover:shadow-md">
                  <CardContent className="p-5 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-[#C8A96E]/10 rounded-lg text-[#C8A96E]">
                        {item.icon}
                      </div>
                      <div>
                        <h3 className="font-bold text-foreground group-hover:text-[#C8A96E] transition-colors">{item.title}</h3>
                        <p className="text-sm text-muted-foreground">{item.desc}</p>
                      </div>
                    </div>
                    <motion.div
                      className="text-muted-foreground group-hover:text-[#C8A96E] transition-colors"
                      whileHover={{ x: 4 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                    >
                      <ChevronRight />
                    </motion.div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
};

export default AdminDashboard;
