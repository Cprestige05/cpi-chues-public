
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Loader2, Save, Wrench, Bell, Mail, Send, ToggleLeft, ToggleRight, FileText, CreditCard, AlertTriangle, Database, DownloadCloud, UploadCloud, History, CheckCircle2, Trash2, HardDrive } from 'lucide-react';
import { useMaintenanceMode } from '@/components/MaintenanceMode.jsx';
import PushNotificationManager from '@/components/PushNotificationManager.jsx';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import pb from '@/lib/pocketbaseClient.js';

const AdminParametresPage = () => {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { isMaintenanceMode, toggleMaintenance } = useMaintenanceMode();
  const [togglingMaintenance, setTogglingMaintenance] = useState(false);
  const [sendingReport, setSendingReport] = useState(false);
  const [reportEnabled, setReportEnabled] = useState(false);

  // ── Backup / Restore state ──────────────────────────────────────────────
  const [backupRunning, setBackupRunning] = useState(false);
  const [restoring,     setRestoring]     = useState(false);
  const [backupHistory, setBackupHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cpi_backup_history') || '[]'); }
    catch { return []; }
  });

  // Collections exported in each backup
  const BACKUP_COLLECTIONS = [
    'registrations', 'users', 'orders', 'payments', 'echeancier',
    'programs', 'biens', 'documents_client', 'app_settings',
    'contact_messages', 'chantier_updates',
  ];

  const handleCreateBackup = async () => {
    setBackupRunning(true);
    try {
      const snapshot = { version: 1, createdAt: new Date().toISOString(), collections: {} };
      let totalRecords = 0;

      for (const col of BACKUP_COLLECTIONS) {
        try {
          const records = await pb.collection(col).getFullList({ $autoCancel: false });
          snapshot.collections[col] = records;
          totalRecords += records.length;
        } catch {
          snapshot.collections[col] = []; // collection missing → skip silently
        }
      }

      // Download as JSON
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      const date = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', 'h');
      a.href     = url;
      a.download = `CPI_backup_${date}.json`;
      a.click();
      URL.revokeObjectURL(url);

      // Save to history (keep last 10)
      const entry = {
        id: Date.now(),
        date: new Date().toISOString(),
        records: totalRecords,
        label: `Sauvegarde du ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
      };
      const newHistory = [entry, ...backupHistory].slice(0, 10);
      setBackupHistory(newHistory);
      localStorage.setItem('cpi_backup_history', JSON.stringify(newHistory));

      toast.success(`Sauvegarde créée — ${totalRecords} enregistrements exportés`);
    } catch (err) {
      console.error('Backup error:', err);
      toast.error('Erreur lors de la création de la sauvegarde');
    } finally {
      setBackupRunning(false);
    }
  };

  const handleRestoreBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!window.confirm(
      '⚠️ ATTENTION : La restauration va écraser les données existantes dans PocketBase.\n\n' +
      'Créez d\'abord une sauvegarde de sécurité si ce n\'est pas déjà fait.\n\n' +
      'Continuer la restauration ?'
    )) return;

    setRestoring(true);
    try {
      const text = await file.text();
      const snapshot = JSON.parse(text);

      if (!snapshot?.collections || !snapshot?.version) {
        toast.error('Fichier de sauvegarde invalide.');
        return;
      }

      let restored = 0;
      let errors = 0;

      for (const [col, records] of Object.entries(snapshot.collections)) {
        if (!Array.isArray(records) || records.length === 0) continue;
        // Only restore safe collections (not users to avoid auth issues)
        if (col === 'users' || col === '_superusers') continue;

        for (const record of records) {
          try {
            const { id, created, updated, collectionId, collectionName, ...data } = record;
            // Try update first, then create
            try {
              await pb.collection(col).update(id, data, { $autoCancel: false });
            } catch {
              await pb.collection(col).create({ id, ...data }, { $autoCancel: false });
            }
            restored++;
          } catch {
            errors++;
          }
        }
      }

      toast.success(`Restauration terminée — ${restored} enregistrements restaurés${errors > 0 ? `, ${errors} erreurs` : ''}`);
    } catch (err) {
      console.error('Restore error:', err);
      toast.error('Erreur lors de la restauration. Vérifiez le fichier.');
    } finally {
      setRestoring(false);
      e.target.value = ''; // reset file input
    }
  };

  const handleDeleteBackupEntry = (id) => {
    const updated = backupHistory.filter(b => b.id !== id);
    setBackupHistory(updated);
    localStorage.setItem('cpi_backup_history', JSON.stringify(updated));
  };

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const records = await pb.collection('app_settings').getFullList({ $autoCancel: false });
        const settingsMap = {};
        records.forEach(r => { settingsMap[r.key] = r; });
        setSettings(settingsMap);
      } catch (error) {
        console.error('Error fetching settings:', error);
        toast.error('Erreur lors du chargement des paramètres');
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();

    pb.collection('app_settings').subscribe('*', (e) => {
      if (e.action === 'update' || e.action === 'create') {
        setSettings(prev => ({ ...prev, [e.record.key]: e.record }));
      }
    });

    return () => {
      pb.collection('app_settings').unsubscribe('*');
    };
  }, []);

  const handleChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: { ...prev[key], value, key }
    }));
  };

  const handleSave = async (keys) => {
    setSaving(true);
    try {
      for (const key of keys) {
        const setting = settings[key];
        if (setting?.id) {
          await pb.collection('app_settings').update(setting.id, { value: setting.value }, { $autoCancel: false });
        } else if (setting?.value !== undefined) {
          await pb.collection('app_settings').create({ key, value: setting.value, type: 'text' }, { $autoCancel: false });
        }
      }
      toast.success('Paramètres enregistrés avec succès');
    } catch (error) {
      console.error('Error saving settings:', error);
      toast.error('Erreur lors de l\'enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const getValue = (key, defaultValue = '') => settings[key]?.value || defaultValue;

  return (
    <>
      <Helmet>
        <title>Paramètres | Admin CPI</title>
      </Helmet>

      <div className="bg-white border-b border-border px-8 py-6 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Paramètres</h1>
          <p className="text-muted-foreground text-sm mt-1">Configuration globale de la plateforme</p>
        </div>
      </div>

      <div className="p-8 max-w-5xl mx-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="animate-spin text-primary" size={48} />
          </div>
        ) : (
          <Tabs defaultValue="info" className="w-full">
            <TabsList className="grid w-full grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 mb-8">
              <TabsTrigger value="info">Infos CPI</TabsTrigger>
              <TabsTrigger value="email">Email & Notifs</TabsTrigger>
              <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
              <TabsTrigger value="domaine">Domaine</TabsTrigger>
              <TabsTrigger value="securite">Sécurité</TabsTrigger>
              <TabsTrigger value="paiements">Paiements</TabsTrigger>
              <TabsTrigger value="systeme">Système</TabsTrigger>
              <TabsTrigger value="rapport">Rapport hebdo</TabsTrigger>
              <TabsTrigger value="sauvegarde" className="flex items-center gap-1">
                <Database size={13} /> Sauvegarde
              </TabsTrigger>
            </TabsList>

            <TabsContent value="info">
              <Card>
                <CardHeader>
                  <CardTitle>Informations de l'entreprise</CardTitle>
                  <CardDescription>Ces informations sont affichées sur le site public et les documents générés.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label>Nom de l'entreprise</Label>
                      <Input value={getValue('nom_entreprise', 'CPI Immobilier')} onChange={(e) => handleChange('nom_entreprise', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Email de contact</Label>
                      <Input type="email" value={getValue('email_contact')} onChange={(e) => handleChange('email_contact', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Téléphone de contact</Label>
                      <Input value={getValue('telephone_contact')} onChange={(e) => handleChange('telephone_contact', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Adresse du siège</Label>
                      <Textarea value={getValue('adresse_siege')} onChange={(e) => handleChange('adresse_siege', e.target.value)} rows={3} />
                    </div>
                  </div>
                  <Button onClick={() => handleSave(['nom_entreprise', 'email_contact', 'telephone_contact', 'adresse_siege'])} disabled={saving} className="gap-2">
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    Enregistrer les modifications
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="email">
              <Card>
                <CardHeader>
                  <CardTitle>Email & Notifications</CardTitle>
                  <CardDescription>Configuration SMTP et paramètres de financement CBAO.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <span className="text-amber-600 mt-0.5 text-lg">⚠️</span>
                    <p className="text-sm text-amber-800 leading-relaxed">
                      La configuration SMTP doit être effectuée directement dans l'interface PocketBase Admin accessible à l'adresse{' '}
                      <strong>cpi-chues.com/_/</strong> pour éviter tout risque de crash serveur.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label>Taux CBAO (%)</Label>
                      <Input type="number" step="0.1" value={getValue('taux_cbao', '7.5')} onChange={(e) => handleChange('taux_cbao', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Durée max Villa (ans)</Label>
                      <Input type="number" value={getValue('duree_villa', '15')} onChange={(e) => handleChange('duree_villa', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Durée max Parcelle (ans)</Label>
                      <Input type="number" value={getValue('duree_parcelle', '7')} onChange={(e) => handleChange('duree_parcelle', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Email Admin (Notifications)</Label>
                      <Input type="email" value={getValue('email_admin')} onChange={(e) => handleChange('email_admin', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Email Comptable</Label>
                      <Input type="email" value={getValue('email_comptable')} onChange={(e) => handleChange('email_comptable', e.target.value)} />
                    </div>
                  </div>
                  <Button onClick={() => handleSave(['taux_cbao', 'duree_villa', 'duree_parcelle', 'email_admin', 'email_comptable'])} disabled={saving} className="gap-2">
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    Enregistrer les modifications
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="whatsapp">
              <Card>
                <CardHeader>
                  <CardTitle>Intégration WhatsApp</CardTitle>
                  <CardDescription>Paramètres du bouton de contact WhatsApp.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 max-w-md">
                    <div className="space-y-2">
                      <Label>Numéro WhatsApp (avec indicatif, ex: +221...)</Label>
                      <Input value={getValue('whatsapp_numero')} onChange={(e) => handleChange('whatsapp_numero', e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>Message par défaut</Label>
                      <Textarea value={getValue('whatsapp_message')} onChange={(e) => handleChange('whatsapp_message', e.target.value)} rows={4} />
                    </div>
                  </div>
                  <Button onClick={() => handleSave(['whatsapp_numero', 'whatsapp_message'])} disabled={saving} className="gap-2">
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    Enregistrer les modifications
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="domaine">
              <Card>
                <CardHeader>
                  <CardTitle>Configuration du Domaine</CardTitle>
                  <CardDescription>Paramètres de l'URL principale du site.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 max-w-md">
                    <div className="space-y-2">
                      <Label>Domaine principal (ex: https://cpi-immobilier.sn)</Label>
                      <Input value={getValue('domaine_principal')} onChange={(e) => handleChange('domaine_principal', e.target.value)} />
                    </div>
                  </div>
                  <Button onClick={() => handleSave(['domaine_principal'])} disabled={saving} className="gap-2">
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    Enregistrer les modifications
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="securite">
              <Card>
                <CardHeader>
                  <CardTitle>Sécurité</CardTitle>
                  <CardDescription>Paramètres de sécurité de la plateforme.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="p-4 bg-muted/50 rounded-lg border border-border">
                    <p className="text-sm text-muted-foreground">Les paramètres de sécurité avancés (2FA, expiration de session) seront disponibles dans une prochaine mise à jour.</p>
                  </div>
                  <Button disabled variant="outline">Enregistrer les modifications</Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="paiements">
              <Card>
                <CardHeader>
                  <CardTitle>Méthodes de Paiement</CardTitle>
                  <CardDescription>Configuration des passerelles de paiement.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="p-4 bg-muted/50 rounded-lg border border-border">
                    <p className="text-sm text-muted-foreground">L'intégration des API de paiement (Wave, Orange Money) est en cours de développement.</p>
                  </div>
                  <Button disabled variant="outline">Enregistrer les modifications</Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="systeme">
              <div className="space-y-6">
                {/* Maintenance Mode */}
                <Card className={isMaintenanceMode ? 'border-orange-300' : 'border-border'}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Wrench size={20} className={isMaintenanceMode ? 'text-orange-600' : 'text-muted-foreground'} />
                      Mode Maintenance
                    </CardTitle>
                    <CardDescription>
                      Lorsque activé, seuls les Super Administrateurs peuvent accéder à la plateforme. Les clients voient une page de maintenance.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className={`flex items-center justify-between p-4 rounded-xl border ${isMaintenanceMode ? 'bg-orange-50 border-orange-200' : 'bg-muted/30 border-border'}`}>
                      <div>
                        <p className={`font-semibold ${isMaintenanceMode ? 'text-orange-700' : 'text-foreground'}`}>
                          {isMaintenanceMode ? '🔧 Mode maintenance ACTIF' : '✅ Plateforme en ligne'}
                        </p>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          {isMaintenanceMode ? 'Les clients voient la page de maintenance.' : 'Tous les utilisateurs ont accès normalement.'}
                        </p>
                      </div>
                      <Button
                        variant={isMaintenanceMode ? 'destructive' : 'outline'}
                        disabled={togglingMaintenance}
                        onClick={async () => {
                          setTogglingMaintenance(true);
                          try { await toggleMaintenance(!isMaintenanceMode); }
                          finally { setTogglingMaintenance(false); }
                        }}
                        className="ml-4 gap-2"
                      >
                        {togglingMaintenance && <Loader2 size={14} className="animate-spin" />}
                        {isMaintenanceMode ? 'Désactiver la maintenance' : 'Activer la maintenance'}
                      </Button>
                    </div>
                    <div className="mt-4 space-y-2">
                      <Label>Message de maintenance (affiché aux clients)</Label>
                      <Input
                        value={getValue('maintenance_message', 'Retour prévu dans quelques heures.')}
                        onChange={(e) => handleChange('maintenance_message', e.target.value)}
                        placeholder="Ex: Retour prévu à 18h00"
                      />
                      <Button onClick={() => handleSave(['maintenance_message'])} size="sm" variant="outline" disabled={saving} className="gap-2">
                        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        Enregistrer le message
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Rappels automatiques */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Bell size={20} className="text-muted-foreground" />
                      Rappels automatiques
                    </CardTitle>
                    <CardDescription>
                      Configuration des rappels envoyés automatiquement aux clients.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                      <p className="font-semibold mb-1">Rappels actifs (configurés sur le serveur) :</p>
                      <ul className="list-disc list-inside space-y-1 text-xs">
                        <li>📋 <strong>Chaque jour à 9h</strong> — Rappel aux clients avec dossiers bloqués depuis +7 jours</li>
                        <li>📄 <strong>Chaque jour à 9h</strong> — Rappel aux clients avec documents manquants</li>
                        <li>📊 <strong>Chaque lundi à 8h</strong> — Rapport hebdomadaire envoyé à l'admin</li>
                      </ul>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Délai avant rappel dossier bloqué (jours)</Label>
                        <Input
                          type="number"
                          min="1"
                          max="30"
                          value={getValue('rappel_delai_bloque', '7')}
                          onChange={e => handleChange('rappel_delai_bloque', e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Email de rapport hebdomadaire</Label>
                        <Input
                          type="email"
                          value={getValue('email_rapport_hebdo', '')}
                          onChange={e => handleChange('email_rapport_hebdo', e.target.value)}
                          placeholder="admin@cpi-chues.com"
                        />
                      </div>
                    </div>
                    <Button
                      onClick={() => handleSave(['rappel_delai_bloque', 'email_rapport_hebdo'])}
                      disabled={saving}
                      className="gap-2"
                      size="sm"
                    >
                      {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      Enregistrer
                    </Button>
                  </CardContent>
                </Card>

                {/* Push Notifications */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Bell size={20} className="text-muted-foreground" />
                      Notifications Push
                    </CardTitle>
                    <CardDescription>
                      Recevez des notifications push sur ce navigateur pour les nouveaux dossiers et événements importants.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <PushNotificationManager />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="rapport">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText size={20} className="text-muted-foreground" />
                      Rapport hebdomadaire automatique
                    </CardTitle>
                    <CardDescription>
                      Un rapport récapitulatif est envoyé chaque lundi à l'adresse configurée.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Toggle */}
                    <div className="flex items-center justify-between p-4 rounded-xl border bg-muted/30">
                      <div>
                        <p className="font-semibold text-foreground">Rapport hebdomadaire</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Envoi automatique chaque lundi à 8h00</p>
                      </div>
                      <button
                        onClick={() => setReportEnabled(v => !v)}
                        className="focus:outline-none"
                        aria-label="Activer/désactiver le rapport"
                      >
                        {reportEnabled
                          ? <ToggleRight size={36} className="text-primary" />
                          : <ToggleLeft size={36} className="text-muted-foreground" />
                        }
                      </button>
                    </div>

                    {/* Email recipient */}
                    <div className="space-y-2">
                      <Label className="flex items-center gap-1.5">
                        <Mail size={14} />
                        Email du destinataire du rapport
                      </Label>
                      <Input
                        type="email"
                        value={getValue('email_rapport_hebdo', '')}
                        onChange={e => handleChange('email_rapport_hebdo', e.target.value)}
                        placeholder="admin@cpi-chues.com"
                      />
                    </div>

                    {/* Preview box */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                      <p className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                        <FileText size={14} />
                        Aperçu du contenu du rapport
                      </p>
                      <ul className="space-y-2">
                        {[
                          { icon: <AlertTriangle size={14} className="text-amber-500" />, label: 'Nouveaux dossiers cette semaine', value: '—' },
                          { icon: <CreditCard size={14} className="text-green-500" />, label: 'Paiements reçus', value: '—' },
                          { icon: <FileText size={14} className="text-red-500" />, label: 'Dossiers avec documents manquants', value: '—' },
                          { icon: <Send size={14} className="text-blue-500" />, label: 'Rappels envoyés', value: '—' },
                        ].map((item, i) => (
                          <li key={i} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                            <span className="flex items-center gap-2 text-slate-600">
                              {item.icon}
                              {item.label}
                            </span>
                            <span className="font-bold text-slate-800 bg-slate-200 px-2 py-0.5 rounded text-xs">{item.value}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs text-slate-400 italic">Les valeurs réelles sont calculées au moment de l'envoi.</p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 flex-wrap">
                      <Button
                        onClick={() => handleSave(['email_rapport_hebdo'])}
                        disabled={saving}
                        className="gap-2"
                        size="sm"
                      >
                        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        Enregistrer
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={sendingReport}
                        className="gap-2"
                        onClick={async () => {
                          setSendingReport(true);
                          try {
                            const res = await fetch('/api/reports/weekly', { method: 'POST' });
                            if (res.ok) {
                              toast.success('Rapport envoyé avec succès !');
                            } else {
                              toast.info('Rapport déclenché (réponse serveur : ' + res.status + ')');
                            }
                          } catch (e) {
                            toast.info('Endpoint /api/reports/weekly appelé (vérifiez les logs serveur).');
                          } finally {
                            setSendingReport(false);
                          }
                        }}
                      >
                        {sendingReport ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                        Envoyer maintenant
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ── SAUVEGARDE & RESTAURATION ── */}
            <TabsContent value="sauvegarde">
              <div className="space-y-6">

                {/* Warning banner */}
                <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                  <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-amber-800">Fonctionnalité réservée à l'Administrateur</p>
                    <p className="text-sm text-amber-700 mt-0.5">
                      La sauvegarde exporte toutes les données critiques de la plateforme (inscriptions, commandes,
                      paiements, programmes, etc.) en JSON. La restauration réinjecte ces données dans PocketBase.
                      Toujours créer une sauvegarde avant toute modification importante.
                    </p>
                  </div>
                </div>

                {/* Create backup */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <HardDrive size={20} className="text-[#1400FF]" />
                      Créer une sauvegarde
                    </CardTitle>
                    <CardDescription>
                      Exporte toutes les collections importantes en un fichier JSON téléchargeable.
                      Conservez ce fichier en lieu sûr.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs text-gray-600 bg-gray-50 rounded-lg p-4 border">
                      <p className="font-semibold col-span-full text-gray-700 mb-1">Collections sauvegardées :</p>
                      {BACKUP_COLLECTIONS.map(c => (
                        <span key={c} className="flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> {c}
                        </span>
                      ))}
                    </div>
                    <Button
                      onClick={handleCreateBackup}
                      disabled={backupRunning}
                      className="bg-[#1400FF] hover:bg-[#1400FF]/90 text-white gap-2"
                    >
                      {backupRunning
                        ? <><Loader2 size={16} className="animate-spin" /> Export en cours…</>
                        : <><DownloadCloud size={16} /> Créer et télécharger la sauvegarde</>}
                    </Button>
                  </CardContent>
                </Card>

                {/* Restore */}
                <Card className="border-red-100">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <UploadCloud size={20} className="text-red-600" />
                      Restaurer depuis une sauvegarde
                    </CardTitle>
                    <CardDescription>
                      <span className="text-red-600 font-semibold">Action irréversible.</span>{' '}
                      Réimporte les données depuis un fichier JSON de sauvegarde. Les utilisateurs (comptes) ne sont pas
                      restaurés pour éviter les conflits d'authentification.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                      ⚠️ Créez d'abord une sauvegarde complète avant de restaurer. Cette opération peut écraser des données existantes.
                    </div>
                    <div className="flex items-center gap-3">
                      <label className={`cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-lg border-2 border-dashed text-sm font-medium transition-colors ${restoring ? 'opacity-50 pointer-events-none' : 'border-red-300 text-red-700 hover:bg-red-50'}`}>
                        {restoring
                          ? <><Loader2 size={16} className="animate-spin" /> Restauration en cours…</>
                          : <><UploadCloud size={16} /> Choisir un fichier .json</>}
                        <input
                          type="file"
                          accept=".json"
                          className="hidden"
                          onChange={handleRestoreBackup}
                          disabled={restoring}
                        />
                      </label>
                    </div>
                  </CardContent>
                </Card>

                {/* History */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <History size={20} className="text-muted-foreground" />
                      Historique des sauvegardes
                    </CardTitle>
                    <CardDescription>
                      Les 10 dernières sauvegardes créées depuis ce navigateur.
                      Les fichiers sont stockés localement — conservez-les sur un support externe.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {backupHistory.length === 0 ? (
                      <p className="text-center text-gray-400 py-8 text-sm italic">
                        Aucune sauvegarde créée depuis ce navigateur.
                      </p>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {backupHistory.map(b => (
                          <div key={b.id} className="flex items-center justify-between py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-[#1400FF]/10 flex items-center justify-center">
                                <Database className="w-4 h-4 text-[#1400FF]" />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-800">{b.label}</p>
                                <p className="text-xs text-gray-400">{b.records} enregistrements</p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="w-8 h-8 text-gray-400 hover:text-red-500"
                              onClick={() => handleDeleteBackupEntry(b.id)}
                              title="Supprimer de l'historique"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

              </div>
            </TabsContent>

          </Tabs>
        )}
      </div>
    </>
  );
};

export default AdminParametresPage;
