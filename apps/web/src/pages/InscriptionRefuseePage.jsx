import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { XCircle, MessageCircle, LogOut, Home } from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { useAuth } from '@/contexts/AuthContext.jsx';

const BURGUNDY = '#1400FF';
const GOLD     = '#D38918';
const DARK     = '#150E3D';

const InscriptionRefuseePage = () => {
  const { currentUser, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#F4F6FB' }}>
      <Helmet><title>Inscription refusée | CPI Immobilier</title></Helmet>
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow pt-28 lg:pt-32 pb-16 px-4">
        <div className="max-w-xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="bg-white rounded-3xl shadow-xl p-8 md:p-10 text-center">

            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle size={40} className="text-red-500" />
            </div>

            <h1 className="text-2xl font-bold text-gray-800 mb-3">Dossier non retenu</h1>
            <p className="text-gray-500 text-sm leading-relaxed mb-8">
              Bonjour <strong>{currentUser?.name?.split(' ')[0] || ''}</strong>, après examen de votre dossier, votre inscription n'a pas pu être validée.<br /><br />
              Vous avez reçu un email explicatif à <strong>{currentUser?.email}</strong>.
              N'hésitez pas à contacter notre équipe pour obtenir plus d'informations.
            </p>

            <div className="flex flex-col gap-3">
              <a href="https://wa.me/221776649400"
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3.5 rounded-2xl text-sm font-bold text-white"
                style={{ background: '#25D366' }}>
                <MessageCircle size={16} /> Contacter notre équipe
              </a>
              <Link to="/"
                className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold text-gray-600 bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-colors">
                <Home size={16} /> Retour à l'accueil
              </Link>
              <button onClick={logout}
                className="text-sm text-gray-400 hover:text-red-500 transition-colors mt-1 flex items-center justify-center gap-1.5">
                <LogOut size={13} /> Se déconnecter
              </button>
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default InscriptionRefuseePage;
