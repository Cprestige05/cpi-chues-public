
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { toast } from 'sonner';
import { Check, ChevronRight, ChevronLeft, Loader2, Info, Globe, MapPin, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import pb from '@/lib/pocketbaseClient.js';
import { trackEvent } from '@/lib/analytics.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import HeroSection from '@/components/HeroSection.jsx';
import ContextualFAQ from '@/components/ContextualFAQ.jsx';
import { useFormValidation } from '@/hooks/useFormValidation.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { logDebug, logError } from '@/lib/debugUtils.js';

const STORAGE_KEY = 'cpi_registration_form';

const BIENS_OFFICIELS = {
  'PARCELLE': { label: 'Parcelle viabilisée', surface: 225 },
  'F3': { label: 'Villa F3', surface: 84 },
  'F4': { label: 'Villa F4', surface: 99 },
  'F4_R1': { label: 'Villa F4 R+1', surface: 135 }
};

const INITIAL_STATE = {
  profil: 'senegal',
  firstName: '', lastName: '', birthDate: '', ipn: '', matricule_chues: '', academy: '', teachingLevel: '', seniority: '', contractType: '',
  phone: '', whatsapp: '', sameAsPhone: true, email: '', country: 'Sénégal', pays_residence: 'Sénégal', region: '', city: '',
  program: '', typologie_choisie: '', salaire_net: '', profil_enseignant: '', zone_preference: '',
  acceptBankConditions: false, acceptTerms: false, acceptMarketing: false
};

const COUNTRIES = ['Sénégal', 'France', 'États-Unis', 'Canada', 'Maroc', 'Côte d\'Ivoire', 'Espagne', 'Italie', 'Autre'];
const REGIONS = ['Thiès'];

const STEPS = [
  { label: 'Identité', number: 1 },
  { label: 'Coordonnées', number: 2 },
  { label: 'Projet', number: 3 },
  { label: 'Récapitulatif', number: 4 },
];

/* ── CSS keyframe injection for confetti ── */
const confettiStyles = `
@keyframes confetti-fall {
  0%   { transform: translateY(-20px) rotate(0deg) scale(1);   opacity: 1; }
  80%  { opacity: 1; }
  100% { transform: translateY(110vh) rotate(720deg) scale(0.5); opacity: 0; }
}
@keyframes confetti-sway {
  0%   { margin-left: 0px; }
  25%  { margin-left: 30px; }
  75%  { margin-left: -30px; }
  100% { margin-left: 0px; }
}
@keyframes input-glow-pulse {
  0%, 100% { box-shadow: 0 0 0 2px rgba(20,0,255,0.3); }
  50%       { box-shadow: 0 0 0 4px rgba(211,137,24,0.4); }
}
.input-animated {
  transition: border-color 0.2s, box-shadow 0.2s;
}
.input-animated:focus {
  border-color: #1400FF;
  box-shadow: 0 0 0 3px rgba(20,0,255,0.18), 0 0 12px rgba(211,137,24,0.2);
  animation: input-glow-pulse 2s ease-in-out infinite;
  outline: none;
}
`;

/* ── Confetti component (CSS-only, no external lib) ── */
const CONFETTI_COLORS = ['#1400FF', '#D38918', '#e9c46a', '#2a9d8f', '#e76f51', '#264653', '#f4a261'];
const Confetti = () => {
  const pieces = Array.from({ length: 60 }, (_, i) => i);
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50" aria-hidden="true">
      {pieces.map(i => {
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        const left = `${Math.random() * 100}%`;
        const delay = `${Math.random() * 2}s`;
        const duration = `${2.5 + Math.random() * 2}s`;
        const size = `${6 + Math.random() * 8}px`;
        const isCircle = i % 3 === 0;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: '-20px',
              left,
              width: size,
              height: size,
              backgroundColor: color,
              borderRadius: isCircle ? '50%' : '2px',
              animation: `confetti-fall ${duration} ${delay} ease-in forwards, confetti-sway ${duration} ${delay} ease-in-out infinite`,
            }}
          />
        );
      })}
    </div>
  );
};

/* ── Animated step progress bar ── */
const StepperProgress = ({ currentStep }) => {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between relative">
        {/* connecting line */}
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-border z-0" />
        <motion.div
          className="absolute top-5 left-0 h-0.5 bg-primary z-0 origin-left"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: (currentStep - 1) / (STEPS.length - 1) }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          style={{ right: 0 }}
        />

        {STEPS.map(({ label, number }) => {
          const isCompleted = currentStep > number;
          const isActive = currentStep === number;
          return (
            <div key={number} className="flex flex-col items-center z-10">
              <motion.div
                animate={{
                  backgroundColor: isCompleted ? '#1400FF' : isActive ? '#1400FF' : 'transparent',
                  borderColor: isActive || isCompleted ? '#1400FF' : '#e5e7eb',
                  scale: isActive ? 1.15 : 1,
                }}
                transition={{ duration: 0.3 }}
                className="w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold text-sm"
                style={{ color: isCompleted || isActive ? '#fff' : '#9ca3af' }}
              >
                {isCompleted ? (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400 }}>
                    <Check size={16} />
                  </motion.span>
                ) : (
                  number
                )}
              </motion.div>
              <motion.span
                animate={{ color: isActive ? '#1400FF' : isCompleted ? '#1400FF' : '#9ca3af', fontWeight: isActive ? 700 : 400 }}
                className="text-xs mt-1.5 hidden sm:block"
              >
                {label}
              </motion.span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ── Staggered field wrapper ── */
const StaggeredField = ({ children, index = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.08 * index, duration: 0.35, ease: 'easeOut' }}
  >
    {children}
  </motion.div>
);

/* ── Animated Input ── */
const AnimatedInput = (props) => (
  <input {...props} className={`w-full p-3 rounded-lg border bg-background outline-none text-foreground input-animated ${props.className || ''}`} />
);

/* ── direction-aware slide variants ── */
const getVariants = (direction) => ({
  enter: { opacity: 0, x: direction > 0 ? 60 : -60 },
  center: { opacity: 1, x: 0 },
  exit:  { opacity: 0, x: direction > 0 ? -60 : 60 },
});

const RegistrationPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();

  // Capture referral code from URL ?ref=REF-XXXXXX
  const referralCodeFromUrl = new URLSearchParams(location.search).get('ref') || '';

  const [isMembreChues, setIsMembreChues] = useState(null);
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const { errors, setErrors, validateEmail } = useFormValidation();

  const [dbPrograms, setDbPrograms] = useState([]);
  const [loadingPrograms, setLoadingPrograms] = useState(true);

  // ── Guard: redirect already-registered users to their dashboard ──
  useEffect(() => {
    if (!currentUser?.id) return;
    pb.collection('registrations').getFirstListItem(`userId="${currentUser.id}"`, { $autoCancel: false })
      .then(existingReg => {
        if (existingReg?.id) {
          toast.info('Vous avez déjà un dossier d\'inscription. Redirection vers votre tableau de bord…');
          navigate('/dashboard');
        }
      })
      .catch(() => { /* 404 = no registration yet, normal */ });
  }, [currentUser?.id]);

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const records = await pb.collection('programs').getFullList({
          filter: 'status != "Complet"',
          sort: '-created',
          $autoCancel: false
        });
        setDbPrograms(records);
      } catch (error) {
        logError('RegistrationPage', 'Error fetching programs', error);
      } finally {
        setLoadingPrograms(false);
      }
    };
    fetchPrograms();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const handleSelectChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const handleNext = () => {
    if (step === 1) {
      if (!formData.firstName?.trim()) { toast.error('Le prénom est requis.'); return; }
      if (!formData.lastName?.trim()) { toast.error('Le nom est requis.'); return; }
      if (!formData.matricule_chues?.trim()) { toast.error('Le numéro d\'accréditif CHUES est requis.'); return; }
    }

    if (step === 2) {
      if (!formData.phone?.trim()) { toast.error('Le téléphone principal est requis.'); return; }
      if (!formData.email?.trim() || !validateEmail(formData.email)) { toast.error('Une adresse email valide est requise.'); return; }
      if (formData.profil === 'senegal' && !formData.region?.trim()) { toast.error('La région souhaitée est requise.'); return; }
      if (formData.profil === 'diaspora' && !formData.pays_residence?.trim()) { toast.error('Le pays de résidence est requis.'); return; }
      if (!formData.academy?.trim()) { toast.error('L\'académie est requise.'); return; }
    }

    setDirection(1);
    setStep(prev => Math.min(prev + 1, 4));
    window.scrollTo(0, 0);
  };

  const handlePrev = () => {
    setDirection(-1);
    setStep(prev => Math.max(prev - 1, 1));
    window.scrollTo(0, 0);
  };

  const handleSubmit = async () => {
    logDebug('RegistrationPage', 'Starting form validation', formData);

    const validationErrors = [];
    if (!formData.firstName?.trim()) validationErrors.push("Le prénom est requis.");
    if (!formData.lastName?.trim()) validationErrors.push("Le nom est requis.");
    if (!formData.email?.trim() || !validateEmail(formData.email)) validationErrors.push("Une adresse email valide est requise.");
    if (!formData.phone?.trim()) validationErrors.push("Le téléphone principal est requis.");
    if (formData.profil === 'senegal' && !formData.region?.trim()) validationErrors.push("La région souhaitée est requise.");
    if (formData.profil === 'diaspora' && !formData.pays_residence?.trim()) validationErrors.push("Le pays de résidence est requis.");
    if (!formData.acceptTerms) validationErrors.push("Vous devez accepter les conditions générales d'utilisation.");

    if (validationErrors.length > 0) {
      logDebug('RegistrationPage', 'Validation failed', validationErrors);
      validationErrors.forEach(err => toast.error(err));
      return;
    }

    setIsSubmitting(true);
    try {
      const emailClean = formData.email.trim().toLowerCase();

      let userId = currentUser?.id || null;
      let tempPassword = null;
      let isNewAccount = false;

      if (!userId) {
        const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
        tempPassword = `CPI-${suffix}`;

        try {
          const newUser = await pb.collection('users').create({
            email: emailClean,
            password: tempPassword,
            passwordConfirm: tempPassword,
            name: `${formData.firstName.trim()} ${formData.lastName.trim()}`,
            role: 'user',
          }, { $autoCancel: false });
          userId = newUser.id;
          isNewAccount = true;
          await pb.collection('users').authWithPassword(emailClean, tempPassword);
        } catch (userErr) {
          logError('RegistrationPage', 'User creation/login attempt', userErr);
          throw new Error('Impossible de créer votre compte. Vérifiez que votre email n\'est pas déjà utilisé ou contactez le support.');
        }
      }

      const submitData = new FormData();

      submitData.append('firstName', formData.firstName.trim());
      submitData.append('lastName', formData.lastName.trim());
      submitData.append('email', emailClean);
      submitData.append('phone', formData.phone.trim());
      submitData.append('acceptTerms', formData.acceptTerms);
      submitData.append('status', 'Nouveau');
      submitData.append('profil', formData.profil);

      if (userId) submitData.append('userId', userId);

      if (formData.profil === 'senegal') {
        submitData.append('region', formData.region.trim());
        submitData.append('country', 'Sénégal');
      } else {
        submitData.append('country', formData.pays_residence.trim());
        submitData.append('pays_residence', formData.pays_residence.trim());
      }

      if (formData.program && formData.program.trim() !== '') {
        const selectedProgram = dbPrograms.find(p => p.id === formData.program || p.titre === formData.program);
        const programTitle = selectedProgram ? selectedProgram.titre : formData.program;
        submitData.append('program', programTitle);
        if (selectedProgram) submitData.append('programId', selectedProgram.id);
      }

      // Save parrain referral code if present in URL
      if (referralCodeFromUrl) {
        submitData.append('parrain_code', referralCodeFromUrl);
      }

      const optionalFields = [
        'whatsapp', 'city', 'birthDate', 'ipn', 'matricule_chues', 'academy',
        'seniority', 'contractType', 'salaire_net',
        'profil_enseignant', 'zone_preference', 'acceptMarketing'
      ];
      optionalFields.forEach(key => {
        if (formData[key] !== undefined && formData[key] !== null && formData[key].toString().trim() !== '') {
          submitData.append(key, formData[key]);
        }
      });

      if (formData.teachingLevel && formData.teachingLevel.trim() !== '') {
        submitData.append('teachingLevel', formData.teachingLevel.trim());
      }

      if (formData.typologie_choisie && formData.typologie_choisie.trim() !== '') {
        submitData.append('typologie_choisie', formData.typologie_choisie);
        submitData.append('propertyType', BIENS_OFFICIELS[formData.typologie_choisie]?.label || formData.typologie_choisie);
      }

      logDebug('RegistrationPage', 'Submitting registration to PocketBase', { userId });

      const record = await pb.collection('registrations').create(submitData, { $autoCancel: false });

      logDebug('RegistrationPage', 'Registration successful', { registrationId: record.id, userId });

      if (userId && formData.profil === 'diaspora' && formData.pays_residence !== 'Sénégal') {
        pb.collection('users').update(userId, {
          est_diaspora: true,
          pays_residence: formData.pays_residence
        }, { $autoCancel: false }).catch(() => {});
      }

      toast.success("Inscription soumise avec succès !");
      localStorage.removeItem(STORAGE_KEY);
      trackEvent('Inscription soumise', { profil: formData.profil, typologie: formData.typologie_choisie || 'non précisé' });

      // Notify admins of new inscription (in-app)
      pb.collection('notifications').create({
        userId: 'broadcast',
        title: `📋 Nouvelle inscription — ${formData.firstName} ${formData.lastName}`,
        message: `${formData.email} · ${formData.phone || 'N/A'} · ${formData.typologie_choisie || 'Type non défini'}`,
        type: 'info',
        isRead: false,
        link: `/admin/inscriptions/${record.id}`,
      }, { $autoCancel: false }).catch(() => {});

      // Résoudre le nom du programme (formData.program contient l'ID PocketBase)
      const programNom = (() => {
        if (!formData.program || formData.program.trim() === '') return 'Non précisé';
        const p = dbPrograms.find(prog => prog.id === formData.program || prog.titre === formData.program);
        return p ? p.titre : formData.program;
      })();

      // Send confirmation email to client
      fetch('/hcgi/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: emailClean,
          subject: `Confirmation inscription CPI - ${formData.firstName} ${formData.lastName}`,
          templateName: 'inscription_client',
          data: {
            firstName:       formData.firstName,
            lastName:        formData.lastName,
            email:           emailClean,
            phone:           formData.phone || 'N/A',
            region:          formData.region || formData.pays_residence || 'N/A',
            typologie:       BIENS_OFFICIELS[formData.typologie_choisie]?.label || formData.typologie_choisie || 'Non précisé',
            programme:       programNom,
            matricule_chues: formData.matricule_chues || 'N/A',
            date:            new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }),
            dashboardUrl:    `${window.location.origin}/connexion`,
          },
        }),
      }).catch(() => {});

      // Send email notification to Admin
      const adminLink = `${window.location.origin}/admin/inscriptions/${record.id}`;
      fetch('/hcgi/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: ['mamadouguueye2001@gmail.com', 'contact@cpi-chues.com'],
          subject: `Nouvelle inscription CPI - ${formData.firstName} ${formData.lastName}`,
          templateName: 'inscription_admin',
          data: {
            firstName:      formData.firstName,
            lastName:       formData.lastName,
            email:          formData.email,
            phone:          formData.phone || 'N/A',
            region:         formData.region || formData.pays_residence || 'N/A',
            typologie:      formData.typologie_choisie || 'Non précisé',
            programme:      programNom,
            matricule_chues: formData.matricule_chues || 'N/A',
            date:           new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }),
            adminLink,
          },
        }),
      }).catch(() => {});

      // Show confetti then navigate
      setShowSuccess(true);
      setTimeout(() => {
        navigate('/inscription/confirmation', {
          state: {
            user: formData,
            reservation: record,
            userId,
          }
        });
      }, 2800);

    } catch (error) {
      logError('RegistrationPage', 'PocketBase submission error', error);

      const exactError = error?.response?.message || error.message || "Erreur inconnue";
      toast.error(`Erreur: ${exactError}`);

      if (error?.response?.data) {
        Object.entries(error.response.data).forEach(([field, errObj]) => {
          toast.error(`${field}: ${errObj.message}`);
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const slideVariants = getVariants(direction);

  /* ── Gate: CHUES membership check ── */
  if (isMembreChues === null) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <style>{confettiStyles}</style>
        <Helmet><title>Vérification CHUES | CPI Immobilier</title></Helmet>
        <Header />
        <main id="main-content" tabIndex={-1} className="flex-grow flex items-center justify-center p-4 pt-24">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Card className="max-w-lg w-full p-8 text-center shadow-xl border-border rounded-2xl">
              <motion.div
                className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6"
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
              >
                <Check className="w-8 h-8 text-primary" />
              </motion.div>
              <h2 className="text-2xl font-semibold mb-2 text-foreground">Êtes-vous membre actif de la CHUES ?</h2>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                L'accès à ce programme immobilier exclusif est strictement réservé aux membres de la Coopérative de l'Habitat.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button variant="outline" className="w-full sm:w-32 h-12 text-base font-bold" onClick={() => setIsMembreChues(false)}>NON</Button>
                <Button className="w-full sm:w-32 h-12 bg-primary hover:brightness-110 text-primary-foreground text-base font-bold" onClick={() => setIsMembreChues(true)}>OUI</Button>
              </div>
            </Card>
          </motion.div>
        </main>
        <Footer />
      </div>
    );
  }

  if (isMembreChues === false) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <style>{confettiStyles}</style>
        <Helmet><title>Adhésion Requise | CPI Immobilier</title></Helmet>
        <Header />
        <main className="flex-grow flex items-center justify-center p-4 pt-24">
          <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}>
            <Card className="max-w-lg w-full p-8 text-center shadow-xl border-orange-200 bg-orange-50/80 rounded-2xl">
              <Info className="w-14 h-14 text-orange-500 mx-auto mb-6" />
              <h2 className="text-2xl font-extrabold mb-4 text-orange-900">Adhésion requise</h2>
              <p className="text-orange-800 mb-8 leading-relaxed text-lg">
                Pour bénéficier du programme CPI, vous devez être membre de la CHUES. Contactez directement la CHUES.
              </p>
              <Button asChild className="w-full h-14 bg-[#25D366] hover:bg-[#1ebd5a] text-white font-bold text-lg rounded-xl">
                <a href="https://wa.me/221781291552" target="_blank" rel="noopener noreferrer">Contacter la CHUES sur WhatsApp</a>
              </Button>
            </Card>
          </motion.div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <style>{confettiStyles}</style>
      <Helmet><title>Inscription au Programme | CPI Immobilier</title></Helmet>
      <Header />

      {/* Confetti + success overlay */}
      <AnimatePresence>
        {showSuccess && (
          <>
            <Confetti />
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="fixed inset-0 z-40 flex items-center justify-center bg-background/80 backdrop-blur-sm"
            >
              <div className="text-center px-8">
                <motion.div
                  animate={{ rotate: [0, -10, 10, -6, 6, 0], scale: [1, 1.2, 1] }}
                  transition={{ duration: 0.7, delay: 0.2 }}
                  className="text-7xl mb-6"
                >
                  🎉
                </motion.div>
                <h2 className="text-3xl font-extrabold text-foreground mb-3">Félicitations !</h2>
                <p className="text-muted-foreground text-lg">Votre inscription a été soumise avec succès.</p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <main className="flex-grow pt-20">
        <HeroSection title="S'inscrire" subtitle="Complétez ce formulaire en 4 étapes." />

        {/* Referral banner */}
        {referralCodeFromUrl && (
          <div className="max-w-6xl mx-auto px-4 pt-4">
            <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-sm text-amber-800">
              <span className="text-xl">🎁</span>
              <span>Vous avez été invité(e) par un membre CPI (<strong>{referralCodeFromUrl}</strong>). Votre inscription sera associée à ce parrain.</span>
            </div>
          </div>
        )}

        <div className="max-w-6xl mx-auto px-4 py-8 w-full grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">

          <div className="bg-card rounded-2xl shadow-lg p-6 md:p-10 border border-border overflow-hidden">
            {/* Animated stepper */}
            <StepperProgress currentStep={step} />

            <div className="relative min-h-[320px]">
              <AnimatePresence mode="wait" initial={false}>

                {/* ── Step 1 ── */}
                {step === 1 && (
                  <motion.div
                    key="step1"
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                  >
                    <h2 className="text-2xl font-bold mb-6 text-foreground border-b border-border pb-4">Qui êtes-vous ?</h2>

                    <StaggeredField index={0}>
                      <div className="mb-8">
                        <label className="text-sm font-bold text-foreground mb-3 block">Profil du candidat *</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <motion.label
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className={`flex items-center p-4 border rounded-xl cursor-pointer transition-colors ${formData.profil === 'senegal' ? 'border-primary bg-primary/5 ring-2 ring-primary border-transparent' : 'border-border hover:border-primary/30'}`}
                          >
                            <input type="radio" name="profil" value="senegal" checked={formData.profil === 'senegal'} onChange={handleChange} className="hidden" />
                            <MapPin className={`mr-3 ${formData.profil === 'senegal' ? 'text-primary' : 'text-muted-foreground'}`} size={20} />
                            <span className="font-bold text-foreground">Résident au Sénégal</span>
                          </motion.label>
                          <motion.label
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className={`flex items-center p-4 border rounded-xl cursor-pointer transition-colors ${formData.profil === 'diaspora' ? 'border-primary bg-primary/5 ring-2 ring-primary border-transparent' : 'border-border hover:border-primary/30'}`}
                          >
                            <input type="radio" name="profil" value="diaspora" checked={formData.profil === 'diaspora'} onChange={handleChange} className="hidden" />
                            <Globe className={`mr-3 ${formData.profil === 'diaspora' ? 'text-primary' : 'text-muted-foreground'}`} size={20} />
                            <span className="font-bold text-foreground">Diaspora</span>
                          </motion.label>
                        </div>
                      </div>
                    </StaggeredField>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <StaggeredField index={1}>
                        <div>
                          <label htmlFor="firstName" className="text-sm font-medium text-foreground mb-2 block">Prénom *</label>
                          <AnimatedInput id="firstName" type="text" name="firstName" value={formData.firstName} onChange={handleChange} />
                        </div>
                      </StaggeredField>
                      <StaggeredField index={2}>
                        <div>
                          <label htmlFor="lastName" className="text-sm font-medium text-foreground mb-2 block">Nom *</label>
                          <AnimatedInput id="lastName" type="text" name="lastName" value={formData.lastName} onChange={handleChange} />
                        </div>
                      </StaggeredField>
                      <StaggeredField index={3}>
                        <div>
                          <label htmlFor="birthDate" className="text-sm font-medium text-foreground mb-2 block">Date de naissance</label>
                          <AnimatedInput id="birthDate" type="date" name="birthDate" value={formData.birthDate} onChange={handleChange} />
                        </div>
                      </StaggeredField>
                      <StaggeredField index={4}>
                        <div>
                          <label htmlFor="ipn" className="text-sm font-medium text-foreground mb-2 block">IPN / Numéro Matricule</label>
                          <AnimatedInput id="ipn" type="text" name="ipn" value={formData.ipn} onChange={handleChange} placeholder="Ex: 123456789" />
                        </div>
                      </StaggeredField>
                      <StaggeredField index={5}>
                        <div className="md:col-span-2">
                          <label htmlFor="matricule_chues" className="text-sm font-medium text-foreground mb-2 block">N° Accréditif CHUES *</label>
                          <AnimatedInput
                            id="matricule_chues"
                            type="text"
                            name="matricule_chues"
                            value={formData.matricule_chues}
                            onChange={handleChange}
                            placeholder="Ex: CHUES-2024-XXXX"
                          />
                          <p className="text-xs text-muted-foreground mt-2 flex items-start gap-1.5">
                            <Info size={14} className="shrink-0 mt-0.5 text-amber-500" />
                            Votre accréditif CHUES sera vérifié par notre équipe. Toute fausse déclaration entraîne l'annulation automatique de l'inscription.
                          </p>
                        </div>
                      </StaggeredField>
                    </div>

                    <StaggeredField index={6}>
                      <motion.button
                        whileHover={{ scale: 1.02, brightness: 1.1 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={handleNext}
                        className="w-full bg-primary hover:brightness-110 text-primary-foreground py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors"
                      >
                        Étape suivante <ChevronRight size={20} />
                      </motion.button>
                    </StaggeredField>
                  </motion.div>
                )}

                {/* ── Step 2 ── */}
                {step === 2 && (
                  <motion.div
                    key="step2"
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                  >
                    <h2 className="text-2xl font-bold mb-8 text-foreground border-b border-border pb-4">Mes coordonnées</h2>

                    {/* ── Contact ── */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <StaggeredField index={0}>
                        <div className="md:col-span-2">
                          <label htmlFor="email" className="text-sm font-medium text-foreground mb-2 block">Adresse Email *</label>
                          <AnimatedInput id="email" type="email" name="email" value={formData.email} onChange={handleChange} />
                        </div>
                      </StaggeredField>
                      <StaggeredField index={1}>
                        <div>
                          <label htmlFor="phone" className="text-sm font-medium text-foreground mb-2 block">Téléphone principal *</label>
                          <AnimatedInput id="phone" type="tel" name="phone" value={formData.phone} onChange={handleChange} />
                        </div>
                      </StaggeredField>
                      <StaggeredField index={2}>
                        <div>
                          <label htmlFor="whatsapp" className="text-sm font-medium text-foreground mb-2 block">Numéro WhatsApp</label>
                          <AnimatedInput id="whatsapp" type="tel" name="whatsapp" value={formData.whatsapp} onChange={handleChange} />
                        </div>
                      </StaggeredField>
                    </div>

                    {/* ── Localisation ── */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <StaggeredField index={3}>
                        <div>
                          {formData.profil === 'senegal' ? (
                            <>
                              <label htmlFor="region" className="text-sm font-medium text-foreground mb-2 block">Région Souhaitée *</label>
                              <Select value={formData.region || ''} onValueChange={v => handleSelectChange('region', v)}>
                                <SelectTrigger id="region" className="w-full h-12 rounded-lg"><SelectValue placeholder="Sélectionnez votre région" /></SelectTrigger>
                                <SelectContent>{REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                              </Select>
                            </>
                          ) : (
                            <>
                              <label htmlFor="pays_residence" className="text-sm font-medium text-foreground mb-2 block">Pays de résidence actuel *</label>
                              <Select value={formData.pays_residence || ''} onValueChange={v => handleSelectChange('pays_residence', v)}>
                                <SelectTrigger id="pays_residence" className="w-full h-12 rounded-lg"><SelectValue placeholder="Sélectionnez un pays" /></SelectTrigger>
                                <SelectContent>{COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                              </Select>
                            </>
                          )}
                        </div>
                      </StaggeredField>
                      <StaggeredField index={4}>
                        <div>
                          <label htmlFor="academy" className="text-sm font-medium text-foreground mb-2 block">Académie *</label>
                          <Select value={formData.academy || ''} onValueChange={v => handleSelectChange('academy', v)}>
                            <SelectTrigger id="academy" className="w-full h-12 rounded-lg"><SelectValue placeholder="Sélectionnez votre académie" /></SelectTrigger>
                            <SelectContent>
                              {REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </StaggeredField>
                    </div>

                    {/* ── Profil professionnel ── */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <StaggeredField index={5}>
                        <div>
                          <label htmlFor="teachingLevel" className="text-sm font-medium text-foreground mb-2 block">Niveau d'enseignement</label>
                          <Select value={formData.teachingLevel || ''} onValueChange={v => handleSelectChange('teachingLevel', v)}>
                            <SelectTrigger id="teachingLevel" className="w-full h-12 rounded-lg"><SelectValue placeholder="Sélectionnez" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Préscolaire">Préscolaire</SelectItem>
                              <SelectItem value="Élémentaire">Élémentaire</SelectItem>
                              <SelectItem value="Moyen">Moyen</SelectItem>
                              <SelectItem value="Secondaire">Secondaire</SelectItem>
                              <SelectItem value="Supérieur">Supérieur</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </StaggeredField>
                      <StaggeredField index={6}>
                        <div>
                          <label htmlFor="contractType" className="text-sm font-medium text-foreground mb-2 block">Type de contrat</label>
                          <Select value={formData.contractType || ''} onValueChange={v => handleSelectChange('contractType', v)}>
                            <SelectTrigger id="contractType" className="w-full h-12 rounded-lg"><SelectValue placeholder="Sélectionnez" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Titulaire fonctionnaire">Titulaire fonctionnaire</SelectItem>
                              <SelectItem value="Contractuel">Contractuel</SelectItem>
                              <SelectItem value="Vacataire">Vacataire</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </StaggeredField>
                      <StaggeredField index={7}>
                        <div>
                          <label htmlFor="seniority" className="text-sm font-medium text-foreground mb-2 block">Ancienneté</label>
                          <Select value={formData.seniority || ''} onValueChange={v => handleSelectChange('seniority', v)}>
                            <SelectTrigger id="seniority" className="w-full h-12 rounded-lg"><SelectValue placeholder="Sélectionnez" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Moins de 2 ans">Moins de 2 ans</SelectItem>
                              <SelectItem value="2 à 5 ans">2 à 5 ans</SelectItem>
                              <SelectItem value="5 à 10 ans">5 à 10 ans</SelectItem>
                              <SelectItem value="Plus de 10 ans">Plus de 10 ans</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </StaggeredField>
                      <StaggeredField index={8}>
                        <div>
                          <label htmlFor="salaire_net" className="text-sm font-medium text-foreground mb-2 block">Salaire net mensuel (FCFA)</label>
                          <AnimatedInput
                            id="salaire_net"
                            type="number"
                            name="salaire_net"
                            value={formData.salaire_net}
                            onChange={handleChange}
                            placeholder="Ex: 350000"
                            min="0"
                          />
                        </div>
                      </StaggeredField>
                    </div>

                    <div className="flex gap-4 mt-2">
                      <motion.button whileTap={{ scale: 0.97 }} onClick={handlePrev} className="flex-1 border border-border text-foreground hover:bg-muted py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors">
                        <ChevronLeft size={20} /> Précédent
                      </motion.button>
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleNext} className="flex-[2] bg-primary hover:brightness-110 text-primary-foreground py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors">
                        Étape suivante <ChevronRight size={20} />
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* ── Step 3 ── */}
                {step === 3 && (
                  <motion.div
                    key="step3"
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                  >
                    <h2 className="text-2xl font-bold mb-8 text-foreground border-b border-border pb-4">Mon projet</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <StaggeredField index={0}>
                        {formData.region === 'Thiès' || formData.profil === 'diaspora' ? (
                          <div className="md:col-span-2 lg:col-span-1">
                            <label htmlFor="program" className="text-sm font-medium text-foreground mb-2 block">Programme souhaité (Optionnel)</label>
                            <Select value={formData.program || undefined} onValueChange={(v) => handleSelectChange('program', v)}>
                              <SelectTrigger id="program" className="w-full h-12 rounded-lg"><SelectValue placeholder="Sélectionnez un programme" /></SelectTrigger>
                              <SelectContent>
                                {dbPrograms.map(p => <SelectItem key={p.id} value={p.id}>{p.titre}</SelectItem>)}
                              </SelectContent>
                            </Select>
                            <p className="text-sm text-muted-foreground mt-2">
                              La sélection d'un programme est optionnelle. Vous pourrez le définir plus tard.
                            </p>
                          </div>
                        ) : (
                          <div className="md:col-span-2 bg-blue-50/60 border border-blue-200 p-5 rounded-xl flex items-start gap-4">
                            <Info className="text-blue-600 shrink-0 mt-0.5" size={24} />
                            <p className="text-blue-800 text-sm md:text-base leading-relaxed">
                              Aucun programme disponible dans votre région pour le moment. Votre inscription nous aide à planifier les prochains programmes — les régions avec le plus d'inscrits seront prioritaires. Vous pouvez poursuivre l'inscription sans sélectionner de programme.
                            </p>
                          </div>
                        )}
                      </StaggeredField>
                    </div>

                    <StaggeredField index={1}>
                      <div className="mt-6">
                        <label htmlFor="typologie_choisie" className="text-sm font-medium text-foreground mb-2 block">Type de bien souhaité</label>
                        <Select value={formData.typologie_choisie || undefined} onValueChange={v => handleSelectChange('typologie_choisie', v)}>
                          <SelectTrigger id="typologie_choisie" className="w-full h-12 rounded-lg"><SelectValue placeholder="Sélectionnez un type de bien" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="PARCELLE">Parcelle viabilisée — 225 m²</SelectItem>
                            <SelectItem value="F3">Villa F3 — 84 m²</SelectItem>
                            <SelectItem value="F4">Villa F4 — 99 m²</SelectItem>
                            <SelectItem value="F4_R1">Villa F4 R+1 — 135 m²</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </StaggeredField>

                    <div className="flex gap-4 mt-8">
                      <motion.button whileTap={{ scale: 0.97 }} onClick={handlePrev} className="flex-1 border border-border text-foreground hover:bg-muted py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors">
                        <ChevronLeft size={20} /> Précédent
                      </motion.button>
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleNext} className="flex-[2] bg-primary hover:brightness-110 text-primary-foreground py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors">
                        Étape suivante <ChevronRight size={20} />
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* ── Step 4 ── */}
                {step === 4 && (
                  <motion.div
                    key="step4"
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                  >
                    <h2 className="text-2xl font-bold mb-6 text-foreground border-b border-border pb-4">Récapitulatif</h2>

                    {/* ── Résumé des informations saisies ── */}
                    <StaggeredField index={0}>
                      <div className="bg-muted/40 rounded-xl border border-border p-5 mb-6 space-y-3">
                        <h3 className="font-semibold text-foreground mb-3 text-sm uppercase tracking-wide">Vos informations</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                          <div>
                            <span className="text-muted-foreground">Nom complet :</span>
                            <span className="ml-2 font-medium text-foreground">{formData.firstName} {formData.lastName}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Email :</span>
                            <span className="ml-2 font-medium text-foreground">{formData.email}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Téléphone :</span>
                            <span className="ml-2 font-medium text-foreground">{formData.phone || '—'}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">{formData.profil === 'diaspora' ? 'Pays de résidence' : 'Région'} :</span>
                            <span className="ml-2 font-medium text-foreground">{formData.profil === 'diaspora' ? (formData.pays_residence || '—') : (formData.region || '—')}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">N° Accréditif CHUES :</span>
                            <span className="ml-2 font-medium text-foreground">{formData.matricule_chues || '—'}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Type de bien :</span>
                            <span className="ml-2 font-medium text-foreground">{BIENS_OFFICIELS[formData.typologie_choisie]?.label || formData.typologie_choisie || '—'}</span>
                          </div>
                          {formData.program && (
                            <div className="sm:col-span-2">
                              <span className="text-muted-foreground">Programme :</span>
                              <span className="ml-2 font-medium text-foreground">
                                {dbPrograms.find(p => p.id === formData.program)?.titre || formData.program}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </StaggeredField>

                    <StaggeredField index={1}>
                      <div className="space-y-4 mb-8">
                        <label className="flex items-start gap-3 cursor-pointer group">
                          <input type="checkbox" name="acceptTerms" checked={formData.acceptTerms} onChange={handleChange} className="mt-1 w-5 h-5 rounded border-border text-primary focus:ring-primary" />
                          <span className="text-sm text-foreground">J'accepte les conditions générales d'utilisation *</span>
                        </label>
                      </div>
                    </StaggeredField>

                    <div className="flex gap-4">
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={handlePrev}
                        disabled={isSubmitting}
                        className="flex-1 border border-border text-foreground hover:bg-muted py-3 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors"
                      >
                        <ChevronLeft size={20} /> Précédent
                      </motion.button>
                      <motion.button
                        whileHover={!isSubmitting ? { scale: 1.02 } : {}}
                        whileTap={!isSubmitting ? { scale: 0.97 } : {}}
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="flex-[2] bg-primary hover:brightness-110 text-primary-foreground py-3 rounded-lg font-bold flex items-center justify-center gap-2 text-lg disabled:opacity-60 transition-colors relative overflow-hidden"
                      >
                        <AnimatePresence mode="wait">
                          {isSubmitting ? (
                            <motion.span
                              key="loading"
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0 }}
                              className="flex items-center gap-2"
                            >
                              <Loader2 className="animate-spin" size={24} />
                              Envoi en cours…
                            </motion.span>
                          ) : (
                            <motion.span
                              key="idle"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="flex items-center gap-2"
                            >
                              <Check size={24} /> Soumettre
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.button>
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </div>

          {/* Right Panel */}
          <div className="hidden lg:block sticky top-24 space-y-6">
            <ContextualFAQ page="registration" />
            <div className="bg-primary p-6 rounded-2xl text-primary-foreground shadow-lg">
              <h4 className="font-bold mb-2">Besoin d'aide ?</h4>
              <p className="text-sm mb-4 leading-relaxed opacity-90">Notre équipe est disponible pour vous accompagner.</p>
              <a href="https://wa.me/221776649400" target="_blank" rel="noopener noreferrer" className="w-full bg-[#25D366] hover:bg-[#1da851] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-md">
                <MessageCircle size={20} /> Discuter sur WhatsApp
              </a>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default RegistrationPage;
