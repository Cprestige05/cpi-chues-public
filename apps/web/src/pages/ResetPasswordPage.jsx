
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Loader2, ChevronRight, Lock, AlertCircle } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import HeroSection from '@/components/HeroSection.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const ResetPasswordPage = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  
  // Watch password to validate passwordConfirm
  const password = watch("password", "");

  useEffect(() => {
    if (!token) {
      toast.error("Le lien de réinitialisation est invalide ou manquant.");
    }
  }, [token]);

  const onSubmit = async (data) => {
    if (!token) {
      toast.error("Jeton manquant. Veuillez demander un nouveau lien.");
      return;
    }

    setIsSubmitting(true);
    try {
      await pb.collection('users').confirmPasswordReset(token, data.password, data.passwordConfirm);
      toast.success("Votre mot de passe a été réinitialisé avec succès.");
      setTimeout(() => navigate('/connexion'), 2000);
    } catch (error) {
      console.error('Reset password error:', error);
      toast.error(error?.response?.message || "Le lien de réinitialisation est invalide ou a expiré.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Helmet>
        <title>Réinitialiser le mot de passe | CPI Immobilier</title>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow pt-24 lg:pt-28">
        <HeroSection 
          title="Nouveau mot de passe"
          breadcrumb={
            <>
              <Link to="/" style={{ color: 'rgba(255,255,255,.6)' }} className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight size={12} style={{ color: 'rgba(255,255,255,.6)' }} />
              <Link to="/connexion" style={{ color: 'rgba(255,255,255,.6)' }} className="hover:text-white transition-colors">Connexion</Link>
              <ChevronRight size={12} style={{ color: 'rgba(255,255,255,.6)' }} />
              <span style={{ color: 'rgba(255,255,255,.6)' }}>Nouveau mot de passe</span>
            </>
          }
        />

        <div className="max-w-2xl mx-auto px-4 py-16 w-full flex items-center justify-center">
          <Card className="w-full max-w-md shadow-xl border-0 rounded-2xl overflow-hidden">
            <CardHeader className="text-center pb-6">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-2xl font-bold">Créer un nouveau mot de passe</CardTitle>
              <CardDescription className="text-base mt-2">
                Saisissez votre nouveau mot de passe pour accéder à votre compte.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!token ? (
                <div className="text-center space-y-4">
                  <div className="p-4 bg-destructive/10 text-destructive rounded-xl border border-destructive/20 flex flex-col items-center">
                    <AlertCircle className="w-8 h-8 mb-2" />
                    <p className="font-medium">Lien invalide</p>
                    <p className="text-sm mt-1 text-destructive/80">Le jeton de sécurité est manquant ou incorrect.</p>
                  </div>
                  <Button asChild className="w-full">
                    <Link to="/forgot-password">Demander un nouveau lien</Link>
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-foreground">Nouveau mot de passe</label>
                    <input 
                      type="password"
                      {...register("password", { 
                        required: "Le mot de passe est requis",
                        minLength: { value: 8, message: "Le mot de passe doit contenir au moins 8 caractères" }
                      })}
                      className="w-full p-3 rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary outline-none transition-all"
                      placeholder="••••••••"
                    />
                    {errors.password && <span className="text-destructive text-sm font-medium">{errors.password.message}</span>}
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-foreground">Confirmer le mot de passe</label>
                    <input 
                      type="password"
                      {...register("passwordConfirm", { 
                        required: "Veuillez confirmer votre mot de passe",
                        validate: value => value === password || "Les mots de passe ne correspondent pas"
                      })}
                      className="w-full p-3 rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary outline-none transition-all"
                      placeholder="••••••••"
                    />
                    {errors.passwordConfirm && <span className="text-destructive text-sm font-medium">{errors.passwordConfirm.message}</span>}
                  </div>

                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full h-12 text-base font-bold mt-4"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Réinitialisation...
                      </>
                    ) : (
                      'Réinitialiser le mot de passe'
                    )}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ResetPasswordPage;
