import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { Clock, CheckCircle, FileText, MessageCircle, LogOut, RefreshCw } from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { useAuth } from '@/contexts/AuthContext.jsx';

const BURGUNDY = '#1400FF';
const GOLD     = '#D38918';
const DARK     = '#150E3D';

const steps = [
  { num: 1, title: 'Dossier reçu',         desc: 'Votre demande d\'inscription a bien été enregistrée.',       done: true  },
  { num: 2, title: 'Vérification en cours', desc: 'Notre équipe examine votre dossier (24–48h ouvrables).',     done: false },
  { num: 3, title: 'Validation du compte',  desc: 'Vous recevrez un email dès que votre compte est activé.',    done: false },
  { num: 4, title: 'Accès au tableau de bord', desc: 'Déposez vos documents et suivez votre dossier en ligne.', done: false },
];

const PendingValidationPage = () => {
  const { currentUser, logout, refreshRegistrationStatus } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshRegistrationStatus();
    setTimeout(() => setRefreshing(false), 1200);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F4F6FB' }}>
      <Helmet><title>Compte en attente de validation | CPI Immobilier</title></Helmet>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow pt-28 lg:pt-32 pb-16 px-4">
        <div className="max-w-2xl mx-auto">

          {/* Hero card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="rounded-3xl overflow-hidden shadow-xl mb-8"
            style={{ background: DARK }}>

            {/* Gold accent */}
            <div className="h-[3px]" style={{ background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />

            <div className="p-8 md:p-10 text-center">
              {/* Animated clock */}
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ background: 'rgba(211,137,24,0.12)', border: `2px solid rgba(211,137,24,0.3)` }}>
                <Clock size={36} style={{ color: GOLD }} />
              </motion.div>

              <h1 className="text-2xl md:text-3xl font-bold text-white mb-3">
                Compte en attente de validation
              </h1>
              <p className="text-white/60 text-sm leading-relaxed max-w-md mx-auto">
                Bonjour <span style={{ color: GOLD }} className="font-semibold">{currentUser?.name?.split(' ')[0] || 'Cher enseignant'}</span>,
                votre inscription a bien été reçue. Notre équipe la vérifie sous 24–48h ouvrables.
              </p>

              <div className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
                style={{ background: 'rgba(211,137,24,0.12)', color: GOLD, border: `1px solid rgba(211,137,24,0.25)` }}>
                <Clock size={14} /> Vérification en cours
              </div>
            </div>
          </motion.div>

          {/* Steps */}
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.5 }}
            className="bg-white rounded-3xl shadow-md p-6 md:p-8 mb-6">
            <h2 className="font-bold text-gray-800 mb-5 text-lg">Suivi de votre dossier</h2>
            <div className="space-y-4">
              {steps.map((step, i) => (
                <div key={step.num} className="flex gap-4 items-start">
                  <div className="flex flex-col items-center">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                      step.done ? 'text-white' : i === 1 ? 'text-white' : 'text-gray-400 bg-gray-100'
                    }`}
                      style={step.done ? { background: BURGUNDY } : i === 1 ? { background: GOLD } : {}}>
                      {step.done ? <CheckCircle size={18} /> : step.num}
                    </div>
                    {i < steps.length - 1 && (
                      <div className="w-px flex-1 mt-1 mb-1 min-h-[20px]"
                        style={{ background: step.done ? `${BURGUNDY}40` : '#e5e7eb' }} />
                    )}
                  </div>
                  <div className="pt-1 pb-4">
                    <p className={`font-semibold text-sm ${step.done ? '' : i === 1 ? 'text-amber-700' : 'text-gray-400'}`}
                      style={step.done ? { color: BURGUNDY } : {}}>
                      {step.title}
                      {i === 1 && <span className="ml-2 text-xs font-normal text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">En cours</span>}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5 }}
            className="grid sm:grid-cols-2 gap-3 mb-6">
            <button onClick={handleRefresh} disabled={refreshing}
              className="flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-semibold bg-white border border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50 transition-all disabled:opacity-60">
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'Vérification…' : 'Actualiser le statut'}
            </button>
            <a href="https://wa.me/221776649400?text=Bonjour%2C%20j%27ai%20inscrit%20mon%20dossier%20et%20j%27aimerais%20avoir%20des%20informations%20sur%20son%20avancement."
              target="_blank" rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold text-white transition-all"
              style={{ background: '#25D366' }}>
              <MessageCircle size={16} /> Contacter via WhatsApp
            </a>
          </motion.div>

          {/* Info box */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
            className="bg-blue-50 border border-blue-100 rounded-2xl p-5 text-sm text-blue-700 flex gap-3 items-start mb-6">
            <FileText size={18} className="shrink-0 mt-0.5 text-blue-500" />
            <div>
              <strong className="block mb-1">Bon à savoir</strong>
              Vous recevrez un email automatique à <strong>{currentUser?.email}</strong> dès que votre compte sera validé ou si des informations complémentaires sont nécessaires.
            </div>
          </motion.div>

          {/* Logout */}
          <div className="text-center">
            <button onClick={logout}
              className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-red-500 transition-colors">
              <LogOut size={14} /> Se déconnecter
            </button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default PendingValidationPage;
