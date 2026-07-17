
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { User, Mail, Phone, MapPin, Building2, CalendarDays, AlertTriangle, Pencil, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { logDebug } from '@/lib/debugUtils.js';

const ClientProfilPage = () => {
  const context = useOutletContext();
  const registration = context?.registration;
  const { currentUser } = useAuth();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({ phone: '', whatsapp: '', city: '' });

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    logDebug('ClientProfilPage', 'Component mounted', { userId: currentUser?.id, hasRegistration: !!registration });
  }, [currentUser, registration]);

  const openEdit = () => {
    setEditForm({
      phone: registration?.phone || '',
      whatsapp: registration?.whatsapp || '',
      city: registration?.city || ''
    });
    setIsEditOpen(true);
  };

  const handleChangePassword = async () => {
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 8) {
      toast.error('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas.');
      return;
    }
    if (!passwordForm.currentPassword) {
      toast.error('Le mot de passe actuel est requis.');
      return;
    }
    setChangingPassword(true);
    try {
      await pb.collection('users').update(currentUser.id, {
        password: passwordForm.newPassword,
        passwordConfirm: passwordForm.confirmPassword,
        oldPassword: passwordForm.currentPassword,
      }, { $autoCancel: false });
      toast.success('Mot de passe changé avec succès');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.message || 'Erreur lors du changement de mot de passe.');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSave = async () => {
    if (!registration?.id) return;
    setSaving(true);
    try {
      await pb.collection('registrations').update(registration.id, {
        phone: editForm.phone,
        whatsapp: editForm.whatsapp,
        city: editForm.city
      }, { $autoCancel: false });
      toast.success('Profil mis à jour avec succès');
      setIsEditOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('Erreur lors de la mise à jour du profil');
    } finally {
      setSaving(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="p-8 text-center">
        <Skeleton className="h-8 w-64 mx-auto mb-4" />
        <Skeleton className="h-64 w-full max-w-2xl mx-auto rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Helmet>
        <title>Mon Profil | CPI Immobilier</title>
      </Helmet>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Mon Profil</h1>
          <p className="text-muted-foreground mt-2">Gérez vos informations personnelles et préférences.</p>
        </div>
        {registration && (
          <Button onClick={openEdit} variant="outline" className="gap-2 shrink-0">
            <Pencil size={16} /> Modifier mon profil
          </Button>
        )}
      </div>

      {!registration && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl flex items-start gap-3">
          <AlertTriangle className="shrink-0 mt-0.5" size={20} />
          <div>
            <h3 className="font-semibold">Dossier d'inscription introuvable</h3>
            <p className="text-sm mt-1">Nous n'avons pas trouvé de dossier d'inscription associé à votre compte. Si vous venez de vous inscrire, veuillez patienter quelques instants.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="border-b border-border bg-muted/20">
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="text-primary" size={20} /> Informations Personnelles
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-1">
              <span className="text-sm text-muted-foreground">Nom Complet</span>
              <p className="font-medium text-foreground text-lg">
                {registration?.firstName || currentUser?.name || 'Non renseigné'} {registration?.lastName || ''}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-sm text-muted-foreground flex items-center gap-2">
                <Mail size={14} /> Adresse Email
              </span>
              <p className="font-medium text-foreground">{currentUser?.email}</p>
            </div>

            <div className="space-y-1">
              <span className="text-sm text-muted-foreground flex items-center gap-2">
                <Phone size={14} /> Téléphone
              </span>
              <p className="font-medium text-foreground">{registration?.phone || 'Non renseigné'}</p>
            </div>

            <div className="space-y-1">
              <span className="text-sm text-muted-foreground flex items-center gap-2">
                <MapPin size={14} /> Pays / Région
              </span>
              <p className="font-medium text-foreground">
                {registration?.country || 'Non renseigné'} {registration?.region ? `- ${registration.region}` : ''}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="border-b border-border bg-muted/20">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="text-primary" size={20} /> Détails d'Inscription
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-1">
              <span className="text-sm text-muted-foreground">Numéro IPN</span>
              <p className="font-mono font-medium text-foreground bg-muted w-fit px-2 py-1 rounded">
                {registration?.ipn || 'En attente'}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-sm text-muted-foreground">Académie</span>
              <p className="font-medium text-foreground">{registration?.academy || 'Non assigné'}</p>
            </div>

            <div className="space-y-1">
              <span className="text-sm text-muted-foreground">Profil Enseignant</span>
              <p className="font-medium text-foreground capitalize">
                {registration?.profil_enseignant?.replace('_', ' ') || 'Non défini'}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-sm text-muted-foreground flex items-center gap-2">
                <CalendarDays size={14} /> Date d'inscription
              </span>
              <p className="font-medium text-foreground">
                {registration?.created ? new Date(registration.created).toLocaleDateString('fr-FR', {
                  day: 'numeric', month: 'long', year: 'numeric'
                }) : 'N/A'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Modifier mon profil</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Téléphone principal</Label>
              <Input
                type="tel"
                value={editForm.phone}
                onChange={e => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="+221 XX XXX XX XX"
              />
            </div>
            <div className="space-y-2">
              <Label>Numéro WhatsApp</Label>
              <Input
                type="tel"
                value={editForm.whatsapp}
                onChange={e => setEditForm(prev => ({ ...prev, whatsapp: e.target.value }))}
                placeholder="+221 XX XXX XX XX"
              />
            </div>
            <div className="space-y-2">
              <Label>Ville</Label>
              <Input
                type="text"
                value={editForm.city}
                onChange={e => setEditForm(prev => ({ ...prev, city: e.target.value }))}
                placeholder="Ex: Dakar"
              />
            </div>
          </div>
          <div className="border-t border-border pt-4 mt-2 space-y-4">
            <p className="text-sm font-semibold text-foreground">Changer mon mot de passe</p>
            <div className="space-y-2">
              <Label>Mot de passe actuel</Label>
              <Input
                type="password"
                value={passwordForm.currentPassword}
                onChange={e => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                placeholder="••••••••"
              />
            </div>
            <div className="space-y-2">
              <Label>Nouveau mot de passe (min. 8 caractères)</Label>
              <Input
                type="password"
                value={passwordForm.newPassword}
                onChange={e => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                placeholder="••••••••"
                minLength={8}
              />
            </div>
            <div className="space-y-2">
              <Label>Confirmer le nouveau mot de passe</Label>
              <Input
                type="password"
                value={passwordForm.confirmPassword}
                onChange={e => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                placeholder="••••••••"
              />
            </div>
            <Button
              variant="outline"
              onClick={handleChangePassword}
              disabled={changingPassword || !passwordForm.currentPassword || !passwordForm.newPassword}
              className="w-full gap-2"
            >
              {changingPassword && <Loader2 size={16} className="animate-spin" />}
              Changer le mot de passe
            </Button>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)} disabled={saving}>
              Annuler
            </Button>
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              {saving && <Loader2 size={16} className="animate-spin" />}
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ClientProfilPage;
