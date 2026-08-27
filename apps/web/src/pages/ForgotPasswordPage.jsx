
import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Loader2, ChevronRight, ArrowLeft, Mail } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import HeroSection from '@/components/HeroSection.jsx';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const ForgotPasswordPage = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setIsSubmitting(true);
    try {
      await pb.collection('users').requestPasswordReset(data.email);
      setIsSuccess(true);
      toast.success("Si un compte existe avec cet email, vous recevrez un lien de réinitialisation");
    } catch (error) {
      console.error('Forgot password error:', error);
      // Always show success to avoid user enumeration
      setIsSuccess(true);
      toast.success("Si un compte existe avec cet email, vous recevrez un lien de réinitialisation");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Helmet>
        <title>Mot de passe oublié | CPI Immobilier</title>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow pt-24 lg:pt-28">
        <HeroSection 
          title="Mot de passe oublié"
          breadcrumb={
            <>
              <Link to="/" style={{ color: 'rgba(255,255,255,.6)' }} className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight size={12} style={{ color: 'rgba(255,255,255,.6)' }} />
              <Link to="/connexion" style={{ color: 'rgba(255,255,255,.6)' }} className="hover:text-white transition-colors">Connexion</Link>
              <ChevronRight size={12} style={{ color: 'rgba(255,255,255,.6)' }} />
              <span style={{ color: 'rgba(255,255,255,.6)' }}>Réinitialisation</span>
            </>
          }
        />

        <div className="max-w-2xl mx-auto px-4 py-16 w-full flex items-center justify-center">
          <Card className="w-full max-w-md shadow-xl border-0 rounded-2xl overflow-hidden">
            <CardHeader className="text-center pb-6">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-2xl font-bold">Mot de passe oublié ?</CardTitle>
              <CardDescription className="text-base mt-2">
                Saisissez votre adresse email et nous vous enverrons un lien pour réinitialiser votre mot de passe.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isSuccess ? (
                <div className="text-center space-y-6">
                  <div className="p-4 bg-green-50 text-green-800 rounded-xl border border-green-200">
                    <p className="font-medium">Vérifiez votre boîte de réception</p>
                    <p className="text-sm mt-1">Si un compte existe avec cette adresse, vous recevrez un email avec les instructions.</p>
                  </div>
                  <Button asChild className="w-full" variant="outline">
                    <Link to="/connexion" className="flex items-center justify-center gap-2">
                      <ArrowLeft size={16} /> Retour à la connexion
                    </Link>
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-foreground">Adresse Email</label>
                    <input 
                      type="email"
                      {...register("email", { 
                        required: "L'email est requis",
                        pattern: { value: /^\S+@\S+$/i, message: "Format d'email invalide" }
                      })}
                      className="w-full p-3 rounded-lg border border-input bg-background text-foreground focus:ring-2 focus:ring-primary outline-none transition-all"
                      placeholder="votre@email.com"
                    />
                    {errors.email && <span className="text-destructive text-sm font-medium">{errors.email.message}</span>}
                  </div>

                  <Button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full h-12 text-base font-bold mt-4"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Envoi en cours...
                      </>
                    ) : (
                      'Envoyer le lien de réinitialisation'
                    )}
                  </Button>
                  
                  <div className="text-center pt-4">
                    <Link to="/connexion" className="text-sm text-muted-foreground hover:text-primary hover:underline transition-colors">
                      Annuler et retourner à la connexion
                    </Link>
                  </div>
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

export default ForgotPasswordPage;
