
import React, { useState, useRef, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2, ChevronRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import HeroSection from '@/components/HeroSection.jsx';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // 2FA state
  const [twoFAStep, setTwoFAStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpExpected, setOtpExpected] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [pendingAuthData, setPendingAuthData] = useState(null);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const navigate = useNavigate();

  // Capture autofill values that browsers inject without firing React onChange
  useEffect(() => {
    const interval = setInterval(() => {
      if (emailRef.current && emailRef.current.value !== email) {
        setEmail(emailRef.current.value);
      }
      if (passwordRef.current && passwordRef.current.value !== password) {
        setPassword(passwordRef.current.value);
      }
    }, 300);
    return () => clearInterval(interval);
  }, [email, password]);

  const validate = () => {
    let valid = true;
    setEmailError('');
    setPasswordError('');

    const emailVal = emailRef.current?.value || email;
    const passVal = passwordRef.current?.value || password;

    if (!emailVal) {
      setEmailError("L'email est requis");
      valid = false;
    } else if (!/^\S+@\S+\.\S+/.test(emailVal)) {
      setEmailError("Email invalide");
      valid = false;
    }
    if (!passVal) {
      setPasswordError("Le mot de passe est requis");
      valid = false;
    }
    return valid;
  };

  const redirectAfterAuth = async (authData) => {
    const role = authData?.record?.role;
    if (role === 'superadmin') {
      navigate('/superadmin/dashboard', { replace: true });
    } else if (role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    } else if (role === 'user') {
      await pb.collection('users').update(authData.record.id, { onboarding_completed: true }, { $autoCancel: false });
      await pb.collection('users').authRefresh({ $autoCancel: false });
      navigate('/dashboard', { replace: true });
    } else if (role === 'agent_commercial' || role === 'commercial') {
      navigate('/agent/dashboard', { replace: true });
    } else if (role === 'agent_terrain') {
      navigate('/agent/terrain', { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  };

  const handleOTPSubmit = async (e) => {
    e.preventDefault();
    setOtpError('');
    if (otpInput.trim() !== otpExpected) {
      setOtpError('Code incorrect. Veuillez réessayer.');
      return;
    }
    toast.success('Vérification réussie — Connexion en cours...');
    await redirectAfterAuth(pendingAuthData);
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    // Always read directly from DOM to bypass any autofill detection issues
    const emailVal = emailRef.current?.value || email;
    const passVal = passwordRef.current?.value || password;

    if (!emailVal || !passVal) {
      if (!emailVal) setEmailError("L'email est requis");
      if (!passVal) setPasswordError("Le mot de passe est requis");
      return;
    }

    setIsSubmitting(true);
    setEmailError('');
    setPasswordError('');

    try {
      const authData = await pb.collection('users').authWithPassword(emailVal.trim(), passVal, {
        $autoCancel: false
      });

      // Check if 2FA is enabled for this user
      if (authData?.record?.twofa_enabled) {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        setOtpExpected(code);
        setOtpCode(code); // displayed as simulation
        setPendingAuthData(authData);
        setTwoFAStep(true);
        setIsSubmitting(false);
        toast.info(`Code de vérification envoyé (simulation) : ${code}`);
        return;
      }

      toast.success('Connexion réussie');
      await redirectAfterAuth(authData);
    } catch (error) {
      const errMsg = error?.response?.message || error?.data?.message || error?.message || '';
      const isPending = errMsg.toLowerCase().includes('verified') || errMsg.toLowerCase().includes('not verified');
      const isWrongCreds = !isPending && (error?.status === 400 || errMsg.toLowerCase().includes('failed to authenticate') || errMsg.toLowerCase().includes('invalid'));
      toast.error(
        isPending   ? 'Compte en attente de validation. Vous recevrez vos identifiants par email dès que votre dossier sera approuvé.' :
        isWrongCreds ? 'Email ou mot de passe incorrect.' :
        `Erreur de connexion${errMsg ? ` : ${errMsg}` : ''}`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Helmet>
        <title>Connexion | CPI Immobilier</title>
      </Helmet>

      <Header />

      <main className="flex-grow pt-24 lg:pt-28">
        <HeroSection
          title="Connexion"
          breadcrumb={
            <>
              <Link to="/" style={{ color: 'rgba(255,255,255,.6)' }} className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight size={12} style={{ color: 'rgba(255,255,255,.6)' }} />
              <span style={{ color: 'rgba(255,255,255,.6)' }}>Connexion</span>
            </>
          }
        />

        <div className="max-w-2xl mx-auto px-4 py-8 w-full flex items-center justify-center">
          <div className="w-full max-w-md bg-card p-8 rounded-2xl shadow-lg border-0">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold mb-2">{twoFAStep ? 'Vérification en 2 étapes' : 'Connexion'}</h1>
              <p className="text-muted-foreground">{twoFAStep ? 'Entrez le code envoyé à votre adresse email' : 'Accédez à votre espace personnel'}</p>
            </div>

            {/* ── 2FA OTP step ── */}
            {twoFAStep ? (
              <form onSubmit={handleOTPSubmit} className="space-y-5">
                <div className="flex flex-col items-center gap-4 py-4">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <ShieldCheck size={32} className="text-primary" />
                  </div>
                  <p className="text-sm text-center text-muted-foreground">
                    Un code à 6 chiffres a été envoyé à <strong>{email}</strong>
                  </p>
                </div>
                <div className="space-y-2">
                  <label htmlFor="otp-code" className="block text-sm font-medium">Code de vérification</label>
                  <input
                    id="otp-code"
                    type="text"
                    maxLength={6}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={otpInput}
                    onChange={e => { setOtpInput(e.target.value.replace(/\D/g,'')); setOtpError(''); }}
                    className="w-full p-3 rounded-lg border border-input bg-background text-foreground text-center text-2xl tracking-[0.5em] font-mono focus:ring-2 focus:ring-primary outline-none transition-all"
                    placeholder="000000"
                    autoFocus
                  />
                  {otpError && <span className="text-destructive text-sm">{otpError}</span>}
                </div>
                <button
                  type="submit"
                  className="w-full flex items-center justify-center bg-primary hover:bg-primary/90 text-primary-foreground h-12 rounded-lg font-medium transition-all mt-2"
                >
                  Vérifier et se connecter
                </button>
                <button
                  type="button"
                  onClick={() => { setTwoFAStep(false); setOtpInput(''); setOtpError(''); }}
                  className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Retour à la connexion
                </button>
              </form>
            ) : (
            <>
            <form onSubmit={onSubmit} className="space-y-5" autoComplete="on">
              {/* Email */}
              <div className="space-y-2">
                <label htmlFor="login-email" className="block text-sm font-medium">Email</label>
                <input
                  id="login-email"
                  ref={emailRef}
                  type="email"
                  name="email"
                  autoComplete="username email"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setEmailError(''); }}
                  className="w-full p-3 rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary outline-none transition-all"
                  placeholder="votre@email.com"
                />
                {emailError && <span className="text-destructive text-sm">{emailError}</span>}
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label htmlFor="login-password" className="block text-sm font-medium">Mot de passe</label>
                <div className="relative">
                  <input
                    id="login-password"
                    ref={passwordRef}
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setPasswordError(''); }}
                    className="w-full p-3 pr-12 rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary outline-none transition-all"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {passwordError && <span className="text-destructive text-sm">{passwordError}</span>}

                <div className="pt-2 text-right">
                  <Link
                    to="/forgot-password"
                    className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                  >
                    Mot de passe oublié ?
                  </Link>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center bg-primary hover:bg-primary/90 text-primary-foreground h-12 rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-6"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Connexion en cours...
                  </>
                ) : (
                  'Se connecter'
                )}
              </button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              Pas encore inscrit ?{' '}
              <Link to="/inscription" className="text-primary font-medium hover:underline">
                Créer un compte
              </Link>
            </div>
            </>
            )} {/* end 2FA conditional */}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default LoginPage;
