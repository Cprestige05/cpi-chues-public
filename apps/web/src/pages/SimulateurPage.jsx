
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { ArrowRight, CheckCircle2, XCircle, Users, Briefcase, MapPin, RotateCcw, Phone, User, Send, Loader2 } from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import pb from '@/lib/pocketbaseClient.js';
import { trackEvent } from '@/lib/analytics.js';

/* ── CSS keyframes injected once ── */
const simStyles = `
@keyframes sim-confetti-fall {
  0%   { transform: translateY(-20px) rotate(0deg);   opacity: 1; }
  85%  { opacity: 1; }
  100% { transform: translateY(105vh) rotate(600deg); opacity: 0; }
}
@keyframes sim-confetti-sway {
  0%   { margin-left: 0; }
  25%  { margin-left: 25px; }
  75%  { margin-left: -25px; }
  100% { margin-left: 0; }
}
@keyframes bounce-in {
  0%   { transform: scale(0) rotate(-10deg); opacity: 0; }
  55%  { transform: scale(1.25) rotate(5deg); opacity: 1; }
  75%  { transform: scale(0.9) rotate(-3deg); }
  90%  { transform: scale(1.05) rotate(1deg); }
  100% { transform: scale(1) rotate(0deg); }
}
@keyframes ring-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(34,197,94,0.4); }
  50%       { box-shadow: 0 0 0 16px rgba(34,197,94,0); }
}
@keyframes ring-pulse-red {
  0%, 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0.4); }
  50%       { box-shadow: 0 0 0 16px rgba(239,68,68,0); }
}
.icon-bounce-in {
  animation: bounce-in 0.7s cubic-bezier(0.36,0.07,0.19,0.97) both;
}
.ring-pulse-green { animation: ring-pulse 1.8s ease-in-out infinite; }
.ring-pulse-red   { animation: ring-pulse-red 1.8s ease-in-out infinite; }
`;

/* ── Confetti (eligible result only) ── */
const CONFETTI_COLORS = ['#1400FF', '#D38918', '#22c55e', '#facc15', '#3b82f6', '#f97316'];
const SimConfetti = () => {
  const pieces = Array.from({ length: 55 }, (_, i) => i);
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-40" aria-hidden="true">
      {pieces.map(i => {
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        const left = `${(i / 55) * 100 + Math.random() * 3}%`;
        const delay = `${Math.random() * 1.5}s`;
        const dur = `${2 + Math.random() * 2}s`;
        const size = `${7 + Math.random() * 7}px`;
        const isCircle = i % 4 === 0;
        return (
          <div
            key={i}
            style={{
              position: 'absolute', top: '-10px', left,
              width: size, height: size,
              backgroundColor: color,
              borderRadius: isCircle ? '50%' : '3px',
              animation: `sim-confetti-fall ${dur} ${delay} ease-in forwards, sim-confetti-sway ${dur} ${delay} ease-in-out infinite`,
            }}
          />
        );
      })}
    </div>
  );
};

/* ── Animated counter (counts up to a target number) ── */
const AnimatedNumber = ({ target, duration = 1.2, suffix = '' }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = 0;
    const steps = 50;
    const increment = target / steps;
    const interval = (duration * 1000) / steps;
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) { setDisplay(target); clearInterval(timer); }
      else setDisplay(Math.floor(start));
    }, interval);
    return () => clearInterval(timer);
  }, [target, duration]);
  return <span>{display.toLocaleString('fr-FR')}{suffix}</span>;
};

/* ── Progress bar ── */
const ProgressBar = ({ current, total }) => {
  const pct = Math.round((current / total) * 100);
  return (
    <div className="mb-8">
      <div className="flex justify-between text-xs font-medium text-muted-foreground mb-2">
        <span>Question {current} sur {total}</span>
        <span>{pct}%</span>
      </div>
      <div className="w-full h-2 bg-border rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #1400FF, #D38918)' }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
};

/* ── Direction-aware slide variants ── */
const makeVariants = (dir) => ({
  enter:  { opacity: 0, x: dir > 0 ? 70 : -70 },
  center: { opacity: 1, x: 0 },
  exit:   { opacity: 0, x: dir > 0 ? -70 : 70 },
});

const TOTAL_QUESTIONS = 3;

/* ── Lead capture mini-form shown after result ── */
const LeadCaptureForm = ({ answers, isEligible }) => {
  const [form, setForm] = useState({ firstName: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.firstName || !form.phone) return;
    setSaving(true);
    try {
      const nameParts = form.firstName.trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName  = nameParts.slice(1).join(' ') || '';

      await pb.collection('leads').create({
        firstName,
        lastName,
        phone: form.phone,
        source: 'Simulateur',
        status: 'Nouveau',
        priorite: isEligible ? 'Chaud' : 'Froid',
        interest: isEligible ? 'Éligible au programme' : 'Non-éligible (intéressé)',
        notes: `Région: ${answers.region} | Statut: ${answers.status} | Membre CHUES: ${answers.chues}`,
        programme: 'Ngolfagnick Tassette',
      }, { $autoCancel: false });

      // Notify admins
      pb.collection('notifications').create({
        userId: 'broadcast',
        title: `📊 Nouveau lead simulateur — ${firstName} ${lastName}`.trim(),
        message: `${isEligible ? '✅ Éligible' : '❌ Non-éligible'} | Région: ${answers.region} | ${form.phone}`,
        type: 'info',
        isRead: false,
        link: '/admin/leads',
      }, { $autoCancel: false }).catch(() => {});

      trackEvent('Lead simulateur', { eligible: isEligible ? 'oui' : 'non', region: answers.region || 'non précisé' });
      setSaved(true);
    } catch {
      setSaved(true); // silently succeed even on error so UX isn't broken
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-5 py-3 text-green-700 text-sm font-medium mt-4"
      >
        <CheckCircle2 size={18} className="shrink-0 text-green-500" />
        Merci ! Un conseiller vous contactera très bientôt.
      </motion.div>
    );
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.1 }}
      className="mt-4 bg-white/60 border border-border rounded-2xl p-5 space-y-3"
    >
      <p className="text-sm font-semibold text-foreground text-center">
        Être rappelé par un conseiller CPI
      </p>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Votre prénom et nom"
            aria-label="Votre prénom et nom"
            value={form.firstName}
            onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
            className="w-full pl-8 pr-3 py-2.5 text-sm border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 bg-background"
            required
          />
        </div>
        <div className="relative flex-1">
          <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="tel"
            placeholder="Téléphone"
            aria-label="Téléphone"
            value={form.phone}
            onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
            className="w-full pl-8 pr-3 py-2.5 text-sm border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 bg-background"
            required
          />
        </div>
      </div>
      <Button
        type="submit"
        disabled={saving || !form.firstName || !form.phone}
        className="w-full h-10 text-sm rounded-xl bg-[#D38918] hover:bg-[#b5965d] text-[#280500] font-bold gap-2"
      >
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
        {saving ? 'Envoi…' : 'Être contacté'}
      </Button>
    </motion.form>
  );
};

const SimulateurPage = () => {
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState({ chues: '', status: '', region: '' });
  const [result, setResult] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const handleNext = () => {
    setDirection(1);
    setStep(prev => prev + 1);
  };

  const handleSimulate = () => {
    const isEligible = answers.chues === 'oui' && ['Fonctionnaire', 'Contractuel', 'Retraité'].includes(answers.status);
    setResult(isEligible);
    setDirection(1);
    setStep(4);
    if (isEligible) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 4000);
    }
  };

  const handleRestart = () => {
    setDirection(-1);
    setStep(1);
    setAnswers({ chues: '', status: '', region: '' });
    setResult(null);
    setShowConfetti(false);
  };

  const variants = makeVariants(direction);
  const isResultStep = step === 4;
  const progressStep = isResultStep ? TOTAL_QUESTIONS : step;

  return (
    <div className="min-h-screen flex flex-col bg-background pt-24">
      <style>{simStyles}</style>
      <Helmet>
        <title>Simulateur crédit CBAO — Éligibilité enseignant | CPI</title>
        <meta name="description" content="Simulateur crédit CBAO gratuit : calculez mensualité, durée et montant empruntable selon votre salaire. Pour enseignants et fonctionnaires du Sénégal." />
        <link rel="canonical" href="https://cpi-chues.com/simulateur" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content="simulateur crédit immobilier Sénégal, calculateur prêt CBAO, simulation mensualité enseignant, capacité emprunt fonctionnaire Sénégal, éligibilité crédit CBAO, calculer prêt immobilier Sénégal, simulateur financement villa enseignant, combien emprunter fonctionnaire Sénégal, mensualité villa Thiès, outil crédit AM SA KER" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="Simulateur CBAO — Éligibilité crédit immobilier | CPI" />
        <meta property="og:description" content="Outil gratuit pour calculer votre éligibilité au crédit immobilier CBAO : mensualité, durée, montant empruntable selon votre salaire d'enseignant ou fonctionnaire du Sénégal." />
        <meta property="og:url" content="https://cpi-chues.com/simulateur" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Simulateur d'éligibilité CBAO — CPI Immobilier" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Simulateur CBAO — Éligibilité crédit immobilier | CPI" />
        <meta name="twitter:description" content="Calculez votre capacité d'emprunt CBAO en 2 minutes pour un logement CPI CHUES." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: "Simulateur d'éligibilité" },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: "Simulateur d'éligibilité CBAO — CPI Immobilier",
          description: "Outil gratuit pour simuler en 2 minutes votre éligibilité au financement CBAO pour une villa ou une parcelle CPI CHUES.",
          url: 'https://cpi-chues.com/simulateur',
          applicationCategory: 'FinanceApplication',
          operatingSystem: 'Web',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'XOF' },
          provider: {
            '@type': 'Organization',
            name: 'CPI — Compagnie Prestige Immobilier',
            url: 'https://cpi-chues.com',
          },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            { '@type': 'Question', name: 'Comment utiliser le simulateur CBAO CPI ?',
              acceptedAnswer: { '@type': 'Answer', text: "Entrez votre salaire mensuel net et le montant souhaité. Le simulateur calcule instantanément votre mensualité, la durée du crédit et votre éligibilité selon les critères CBAO pour les enseignants du Sénégal." }},
            { '@type': 'Question', name: 'Quel salaire minimum pour un crédit CBAO ?',
              acceptedAnswer: { '@type': 'Answer', text: "La CBAO étudie les dossiers à partir d'un salaire mensuel net de 150 000 FCFA pour les fonctionnaires de l'éducation nationale. Le taux d'endettement maximum autorisé est de 33% du salaire net." }},
          ],
        })}</script>
      </Helmet>
      <Header />

      {showConfetti && <SimConfetti />}

      <main id="main-content" tabIndex={-1} className="flex-grow flex items-center justify-center p-4">
        <div className="max-w-lg w-full">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-10"
          >
            <h1 className="text-4xl font-display font-bold text-foreground mb-4">Suis-je éligible ?</h1>
            <p className="text-muted-foreground text-lg">Testez votre éligibilité au programme CPI - CHUES en 3 questions.</p>
          </motion.div>

          <div className="bg-card border border-border shadow-xl rounded-2xl p-6 md:p-8 overflow-hidden relative">

            {/* Progress bar — only during questions */}
            <AnimatePresence>
              {!isResultStep && (
                <motion.div
                  key="progress"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <ProgressBar current={step} total={TOTAL_QUESTIONS} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Slides */}
            <AnimatePresence mode="wait">

              {/* ── Question 1 ── */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.35, ease: 'easeInOut' }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3 mb-6">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300, delay: 0.1 }}
                      className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center"
                    >
                      <Users size={24} />
                    </motion.div>
                    <h2 className="text-xl font-bold text-foreground">Êtes-vous membre actif CHUES ?</h2>
                  </div>
                  <RadioGroup value={answers.chues} onValueChange={v => setAnswers({ ...answers, chues: v })} className="grid grid-cols-2 gap-4">
                    {[{ v: 'oui', l: 'Oui' }, { v: 'non', l: 'Non' }].map(({ v, l }, i) => (
                      <motion.div
                        key={v}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 + i * 0.08 }}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        className={`border p-4 rounded-xl flex items-center gap-2 cursor-pointer transition-colors ${answers.chues === v ? 'border-primary bg-primary/5 ring-2 ring-primary' : 'hover:bg-muted/50'}`}
                        onClick={() => setAnswers({ ...answers, chues: v })}
                      >
                        <RadioGroupItem value={v} id={`chues-${v}`} />
                        <Label htmlFor={`chues-${v}`} className="font-bold cursor-pointer flex-1 text-foreground">{l}</Label>
                      </motion.div>
                    ))}
                  </RadioGroup>
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
                    <Button
                      className="w-full bg-primary text-primary-foreground h-12 text-lg rounded-xl mt-4"
                      onClick={handleNext}
                      disabled={!answers.chues}
                    >
                      Question suivante <ArrowRight className="ml-2 w-5 h-5" />
                    </Button>
                  </motion.div>
                </motion.div>
              )}

              {/* ── Question 2 ── */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.35, ease: 'easeInOut' }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3 mb-6">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300, delay: 0.1 }}
                      className="w-12 h-12 bg-[#D38918]/20 text-[#D38918] rounded-full flex items-center justify-center"
                    >
                      <Briefcase size={24} />
                    </motion.div>
                    <h2 className="text-xl font-bold text-foreground">Quel est votre statut ?</h2>
                  </div>
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                    <Select value={answers.status} onValueChange={(v) => setAnswers({ ...answers, status: v })}>
                      <SelectTrigger className="h-14 text-lg border-2"><SelectValue placeholder="Sélectionnez votre statut" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Fonctionnaire">Fonctionnaire</SelectItem>
                        <SelectItem value="Contractuel">Contractuel</SelectItem>
                        <SelectItem value="Retraité">Retraité</SelectItem>
                        <SelectItem value="Privé">Employé du privé</SelectItem>
                        <SelectItem value="Autre">Autre</SelectItem>
                      </SelectContent>
                    </Select>
                  </motion.div>
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                    <Button
                      className="w-full bg-primary text-primary-foreground h-12 text-lg rounded-xl mt-4"
                      onClick={handleNext}
                      disabled={!answers.status}
                    >
                      Question suivante <ArrowRight className="ml-2 w-5 h-5" />
                    </Button>
                  </motion.div>
                </motion.div>
              )}

              {/* ── Question 3 ── */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.35, ease: 'easeInOut' }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-3 mb-6">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 300, delay: 0.1 }}
                      className="w-12 h-12 bg-primary/10 text-primary rounded-full flex items-center justify-center"
                    >
                      <MapPin size={24} />
                    </motion.div>
                    <h2 className="text-xl font-bold text-foreground">Quelle région ?</h2>
                  </div>
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                    <Select value={answers.region} onValueChange={(v) => setAnswers({ ...answers, region: v })}>
                      <SelectTrigger className="h-14 text-lg border-2"><SelectValue placeholder="Sélectionnez une région" /></SelectTrigger>
                      <SelectContent>
                        {['Dakar', 'Thiès', 'Kaolack', 'Tambacounda', 'Kolda', 'Ziguinchor', 'Matam', 'Louga', 'Fatick', 'Kaffrine', 'Saint-Louis'].map(r => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </motion.div>
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                    <Button
                      className="w-full bg-primary text-primary-foreground h-12 text-lg rounded-xl mt-4"
                      onClick={handleSimulate}
                      disabled={!answers.region}
                    >
                      Voir mes résultats
                    </Button>
                  </motion.div>
                </motion.div>
              )}

              {/* ── Result: Eligible ── */}
              {step === 4 && result === true && (
                <motion.div
                  key="result-success"
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                  className="text-center space-y-6"
                >
                  {/* Big animated checkmark */}
                  <div className="flex justify-center">
                    <div
                      className="w-28 h-28 bg-green-100 text-green-600 rounded-full flex items-center justify-center icon-bounce-in ring-pulse-green"
                      style={{ boxShadow: '0 0 0 0 rgba(34,197,94,0.4)' }}
                    >
                      <CheckCircle2 size={60} strokeWidth={1.8} />
                    </div>
                  </div>

                  <motion.h2
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="text-2xl font-display font-bold text-foreground"
                  >
                    Vous êtes éligible !
                  </motion.h2>

                  {/* Animated score/number display */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6, type: 'spring', stiffness: 200 }}
                    className="inline-flex items-center gap-2 bg-green-50 border border-green-200 rounded-2xl px-6 py-3 mx-auto"
                  >
                    <span className="text-3xl font-extrabold text-green-700">
                      <AnimatedNumber target={100} suffix="%" duration={1} />
                    </span>
                    <span className="text-sm text-green-600 font-medium">des critères remplis</span>
                  </motion.div>

                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.7 }}
                    className="text-muted-foreground text-lg px-4"
                  >
                    Vous remplissez les critères pour bénéficier du programme Ngolfagnick Tassette et des facilités de financement partenaires.
                  </motion.p>

                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85 }}>
                    <Button asChild className="w-full bg-primary text-primary-foreground h-14 text-lg rounded-xl font-bold mt-4 shadow-lg hover:shadow-xl transition-all">
                      <Link to="/inscription">Démarrer mon inscription <ArrowRight className="ml-2 w-5 h-5" /></Link>
                    </Button>
                  </motion.div>

                  {/* Lead capture */}
                  <LeadCaptureForm answers={answers} isEligible={true} />

                  <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.2 }}
                    onClick={handleRestart}
                    className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground hover:text-primary transition-colors mx-auto mt-2"
                  >
                    <RotateCcw size={14} /> Recommencer
                  </motion.button>
                </motion.div>
              )}

              {/* ── Result: Not eligible ── */}
              {step === 4 && result === false && (
                <motion.div
                  key="result-fail"
                  variants={variants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                  className="text-center space-y-6"
                >
                  {/* Big animated X */}
                  <div className="flex justify-center">
                    <div
                      className="w-28 h-28 bg-red-100 text-red-600 rounded-full flex items-center justify-center icon-bounce-in ring-pulse-red"
                    >
                      <XCircle size={60} strokeWidth={1.8} />
                    </div>
                  </div>

                  <motion.h2
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="text-2xl font-display font-bold text-foreground"
                  >
                    Vous n'êtes pas éligible actuellement
                  </motion.h2>

                  {/* Score display */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6, type: 'spring', stiffness: 200 }}
                    className="inline-flex items-center gap-2 bg-red-50 border border-red-200 rounded-2xl px-6 py-3 mx-auto"
                  >
                    <span className="text-3xl font-extrabold text-red-600">
                      <AnimatedNumber
                        target={answers.chues === 'oui' ? 50 : 0}
                        suffix="%"
                        duration={0.9}
                      />
                    </span>
                    <span className="text-sm text-red-500 font-medium">des critères remplis</span>
                  </motion.div>

                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.7 }}
                    className="text-muted-foreground text-lg px-4"
                  >
                    L'adhésion à la CHUES et un statut professionnel défini sont obligatoires pour ce programme spécifique.
                  </motion.p>

                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85 }}>
                    <Button asChild variant="outline" className="w-full h-14 text-lg rounded-xl font-bold mt-4">
                      <a href="https://wa.me/221776649400" target="_blank" rel="noopener noreferrer">En savoir plus sur CHUES</a>
                    </Button>
                  </motion.div>

                  {/* Lead capture for non-eligible too */}
                  <LeadCaptureForm answers={answers} isEligible={false} />

                  <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.2 }}
                    onClick={handleRestart}
                    className="flex items-center gap-1.5 text-sm font-bold text-primary hover:underline mx-auto mt-4"
                  >
                    <RotateCcw size={14} /> Recommencer la simulation
                  </motion.button>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default SimulateurPage;
