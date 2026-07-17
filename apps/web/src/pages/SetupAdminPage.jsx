
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { toast } from 'sonner';
import { Loader2, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const SetupAdminPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    passwordConfirm: '',
    setupSecret: ''
  });
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [success, setSuccess] = useState(false);
  const [adminExists, setAdminExists] = useState(false);

  const requiresSecret = import.meta.env.VITE_SETUP_SECRET !== undefined;

  useEffect(() => {
    const checkExistingAdmins = async () => {
      try {
        const result = await pb.collection('users').getList(1, 1, {
          filter: "role = 'admin' || role = 'superadmin'",
          $autoCancel: false
        });
        
        if (result.totalItems > 0) {
          setAdminExists(true);
          setTimeout(() => {
            navigate('/connexion');
          }, 3000);
        }
      } catch (error) {
        console.error("Error checking admins:", error);
      } finally {
        setChecking(false);
      }
    };

    checkExistingAdmins();
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password || !formData.passwordConfirm) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    if (formData.password !== formData.passwordConfirm) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }

    if (requiresSecret && formData.setupSecret !== import.meta.env.VITE_SETUP_SECRET) {
      toast.error("Secret d'installation incorrect");
      return;
    }

    setLoading(true);
    try {
      const baseUsername = formData.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '');
      const username = `${baseUsername}_admin`;

      await pb.collection('users').create({
        email: formData.email,
        password: formData.password,
        passwordConfirm: formData.passwordConfirm,
        username: username,
        name: 'Admin CPI',
        role: 'admin',
        emailVisibility: true,
        verified: true,
      }, { $autoCancel: false });

      setSuccess(true);
      toast.success("Administrateur créé avec succès");
      
      setTimeout(() => {
        navigate('/connexion');
      }, 2000);
      
    } catch (error) {
      console.error("Setup error:", error);
      const errorMsg = error?.response?.message 
        || error?.message 
        || "Erreur inconnue";
      toast.error("Erreur : " + errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100 p-4">
        <Loader2 className="animate-spin text-primary w-8 h-8" />
      </div>
    );
  }

  if (adminExists) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100 p-4">
        <Helmet>
          <title>Accès Refusé | CPI Immobilier</title>
        </Helmet>
        <Card className="w-full max-w-md shadow-lg border-0">
          <CardContent className="pt-6">
            <div className="bg-red-50 text-red-700 p-6 rounded-xl flex flex-col items-center text-center space-y-3 border border-red-200">
              <AlertCircle className="w-12 h-12 text-red-500" />
              <h2 className="text-xl font-bold">Accès refusé</h2>
              <p className="font-medium">
                L'installation a déjà été complétée. Un administrateur existe déjà.
              </p>
              <p className="text-sm text-red-600/80">Redirection vers la page de connexion...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100 p-4">
      <Helmet>
        <title>Initialisation Admin | CPI Immobilier</title>
      </Helmet>

      <Card className="w-full max-w-md shadow-lg border-0">
        <CardHeader className="space-y-3 text-center pb-6">
          <div className="mx-auto w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-2">
            <ShieldCheck className="text-primary w-8 h-8" />
          </div>
          <CardTitle className="text-2xl font-bold text-foreground">
            Initialisation Admin
          </CardTitle>
          <CardDescription className="text-base">
            Configuration initiale de la plateforme
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {success ? (
            <div className="bg-emerald-50 text-emerald-700 p-6 rounded-xl flex flex-col items-center text-center space-y-3 border border-emerald-200">
              <CheckCircle2 className="w-12 h-12 text-emerald-500" />
              <p className="font-medium">
                Administrateur créé avec succès. Connectez-vous sur /connexion
              </p>
              <p className="text-sm text-emerald-600/80">Redirection en cours...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Email de l'administrateur"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="focus-visible:ring-primary"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe *</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="Mot de passe"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="focus-visible:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="passwordConfirm">Confirmer le mot de passe *</Label>
                <Input
                  id="passwordConfirm"
                  name="passwordConfirm"
                  type="password"
                  placeholder="Confirmer le mot de passe"
                  value={formData.passwordConfirm}
                  onChange={handleChange}
                  required
                  className="focus-visible:ring-primary"
                />
              </div>

              {requiresSecret && (
                <div className="space-y-2">
                  <Label htmlFor="setupSecret">Secret d'installation *</Label>
                  <Input
                    id="setupSecret"
                    name="setupSecret"
                    type="password"
                    placeholder="Clé secrète d'installation"
                    value={formData.setupSecret}
                    onChange={handleChange}
                    required
                    className="focus-visible:ring-primary"
                  />
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full bg-primary hover:bg-primary/90 text-white h-12 text-base font-medium mt-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Création en cours...
                  </>
                ) : (
                  "Créer l'Administrateur"
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SetupAdminPage;
