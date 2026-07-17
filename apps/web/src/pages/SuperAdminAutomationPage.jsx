
import React, { useState, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import {
  Zap, Plus, Trash2, ToggleLeft, ToggleRight, RefreshCw,
  Loader2, ChevronRight, Play, AlertCircle, CheckCircle2, Info
} from 'lucide-react';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient.js';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const STATUSES = [
  'Nouveau', 'En traitement', 'Validé CPI', 'Transmis à la CBAO',
  'Accord CBAO', 'Contrat signé — documents déposés', 'Commande créée', 'Rejeté',
];

const ACTION_TYPES = [
  { value: 'change_status', label: 'Changer le statut' },
  { value: 'send_notification', label: 'Envoyer une notification' },
  { value: 'send_message', label: 'Envoyer un message' },
];

const EMPTY_FORM = {
  name: '',
  triggerStatus: 'Nouveau',
  conditionField: '',
  conditionValue: '',
  actionType: 'change_status',
  actionValue: '',
  enabled: true,
};

const SuperAdminAutomationPage = () => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(null);

  const fetchRules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await pb.collection('automation_rules').getFullList({ sort: '-created', $autoCancel: false });
      setRules(res);
    } catch (e) {
      if (e?.status !== 404) toast.error('Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRules(); }, [fetchRules]);

  const handleToggle = async (rule) => {
    try {
      const updated = await pb.collection('automation_rules').update(rule.id, { enabled: !rule.enabled }, { $autoCancel: false });
      setRules(prev => prev.map(r => r.id === rule.id ? updated : r));
      toast.success(updated.enabled ? 'Règle activée' : 'Règle désactivée');
    } catch {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette règle d\'automatisation ?')) return;
    try {
      await pb.collection('automation_rules').delete(id, { $autoCancel: false });
      setRules(prev => prev.filter(r => r.id !== id));
      toast.success('Règle supprimée');
    } catch {
      toast.error('Erreur lors de la suppression');
    }
  };

  const handleRunNow = async (rule) => {
    setRunning(rule.id);
    try {
      // Fetch registrations matching trigger status
      const regs = await pb.collection('registrations').getFullList({
        filter: `status = "${rule.triggerStatus}"`,
        $autoCancel: false,
      });

      let processed = 0;
      for (const reg of regs) {
        try {
          if (rule.actionType === 'change_status' && rule.actionValue) {
            await pb.collection('registrations').update(reg.id, { status: rule.actionValue }, { $autoCancel: false });
            // Notify client
            if (reg.userId) {
              await pb.collection('notifications').create({
                userId: reg.userId,
                title: '🔄 Mise à jour de votre dossier',
                message: `Votre dossier est passé au statut "${rule.actionValue}".`,
                type: 'info',
                isRead: false,
              }, { $autoCancel: false });
            }
          } else if (rule.actionType === 'send_notification' && rule.actionValue && reg.userId) {
            await pb.collection('notifications').create({
              userId: reg.userId,
              title: '📢 Information CPI',
              message: rule.actionValue,
              type: 'info',
              isRead: false,
            }, { $autoCancel: false });
          } else if (rule.actionType === 'send_message' && rule.actionValue && reg.userId) {
            await pb.collection('messages').create({
              client_id: reg.userId,
              sender: 'admin',
              contenu: rule.actionValue,
              read: false,
            }, { $autoCancel: false });
          }
          processed++;
        } catch (e) {
          console.warn('Rule action failed for', reg.id, e);
        }
      }

      // Update lastRun + runCount
      await pb.collection('automation_rules').update(rule.id, {
        lastRun: new Date().toISOString(),
        runCount: (rule.runCount || 0) + 1,
      }, { $autoCancel: false });

      await fetchRules();
      toast.success(`Règle exécutée sur ${processed}/${regs.length} dossier(s)`);
    } catch (e) {
      toast.error('Erreur lors de l\'exécution : ' + e.message);
    } finally {
      setRunning(null);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Nom requis'); return; }
    if (!form.actionValue.trim()) { toast.error('Valeur d\'action requise'); return; }
    setSaving(true);
    try {
      const created = await pb.collection('automation_rules').create(form, { $autoCancel: false });
      setRules(prev => [created, ...prev]);
      setForm(EMPTY_FORM);
      setShowForm(false);
      toast.success('Règle créée');
    } catch (e) {
      toast.error('Erreur : ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const actionTypeLabel = (type) => ACTION_TYPES.find(a => a.value === type)?.label || type;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <Helmet><title>Automatisations | SuperAdmin</title></Helmet>

      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Zap className="text-[#C8A96E]" /> Automatisations
          </h1>
          <p className="text-muted-foreground mt-1">
            Déclenchez des actions automatiques selon le statut des dossiers
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={fetchRules} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </Button>
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus size={16} /> Nouvelle règle
          </Button>
        </div>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800">
        <Info size={18} className="shrink-0 mt-0.5 text-blue-500" />
        <p>
          Les règles sont exécutées manuellement (bouton "Exécuter") ou peuvent être déclenchées automatiquement depuis les rappels quotidiens.
          Chaque règle cible tous les dossiers au statut déclencheur.
        </p>
      </div>

      {/* Create form */}
      {showForm && (
        <Card className="border-[#C8A96E]/40 shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus size={16} className="text-[#C8A96E]" /> Nouvelle règle d'automatisation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-sm font-medium">Nom de la règle *</label>
                <input
                  className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Ex: Notifier après accord CBAO"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Statut déclencheur</label>
                <select
                  className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  value={form.triggerStatus}
                  onChange={e => setForm(p => ({ ...p, triggerStatus: e.target.value }))}
                >
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Type d'action</label>
                <select
                  className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                  value={form.actionType}
                  onChange={e => setForm(p => ({ ...p, actionType: e.target.value, actionValue: '' }))}
                >
                  {ACTION_TYPES.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-sm font-medium">
                  {form.actionType === 'change_status' ? 'Nouveau statut *' : 'Message / Notification *'}
                </label>
                {form.actionType === 'change_status' ? (
                  <select
                    className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    value={form.actionValue}
                    onChange={e => setForm(p => ({ ...p, actionValue: e.target.value }))}
                  >
                    <option value="">-- Choisir --</option>
                    {STATUSES.filter(s => s !== form.triggerStatus).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                ) : (
                  <textarea
                    className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                    rows={3}
                    placeholder="Contenu du message ou de la notification..."
                    value={form.actionValue}
                    onChange={e => setForm(p => ({ ...p, actionValue: e.target.value }))}
                  />
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="enabled"
                checked={form.enabled}
                onChange={e => setForm(p => ({ ...p, enabled: e.target.checked }))}
                className="rounded"
              />
              <label htmlFor="enabled" className="text-sm">Activer immédiatement</label>
            </div>
            <div className="flex gap-3 pt-2">
              <Button onClick={handleSave} disabled={saving} className="gap-2">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                Enregistrer
              </Button>
              <Button variant="outline" onClick={() => { setShowForm(false); setForm(EMPTY_FORM); }}>
                Annuler
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rules list */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-muted-foreground w-8 h-8" />
        </div>
      ) : rules.length === 0 ? (
        <Card className="border-dashed bg-muted/10">
          <CardContent className="flex flex-col items-center py-16 text-center">
            <Zap size={48} className="text-muted-foreground/30 mb-4" />
            <h3 className="font-bold text-foreground">Aucune règle d'automatisation</h3>
            <p className="text-muted-foreground text-sm mt-1">Créez votre première règle pour automatiser les actions répétitives.</p>
            <Button className="mt-4 gap-2" onClick={() => setShowForm(true)}>
              <Plus size={14} /> Créer une règle
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {rules.map(rule => (
            <Card key={rule.id} className={`border-border shadow-sm transition-all ${!rule.enabled ? 'opacity-60' : ''}`}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className={`mt-0.5 p-2 rounded-lg shrink-0 ${rule.enabled ? 'bg-green-100 text-green-600' : 'bg-muted text-muted-foreground'}`}>
                      <Zap size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-foreground">{rule.name}</h3>
                        <Badge variant="outline" className={rule.enabled ? 'border-green-300 text-green-700' : 'border-muted text-muted-foreground'}>
                          {rule.enabled ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1.5 flex-wrap">
                        <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-medium">{rule.triggerStatus}</span>
                        <ChevronRight size={14} />
                        <span className="text-xs font-medium text-[#8B1A1A]">{actionTypeLabel(rule.actionType)}</span>
                        {rule.actionValue && (
                          <>
                            <ChevronRight size={14} />
                            <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-xs font-medium truncate max-w-[200px]">
                              {rule.actionValue}
                            </span>
                          </>
                        )}
                      </div>
                      {rule.lastRun && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Dernière exécution : {new Date(rule.lastRun).toLocaleString('fr-FR')}
                          {rule.runCount > 0 && ` · ${rule.runCount} fois`}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRunNow(rule)}
                      disabled={running === rule.id || !rule.enabled}
                      className="gap-1.5 h-8 text-xs"
                    >
                      {running === rule.id
                        ? <Loader2 size={12} className="animate-spin" />
                        : <Play size={12} />
                      }
                      Exécuter
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleToggle(rule)}
                      title={rule.enabled ? 'Désactiver' : 'Activer'}
                    >
                      {rule.enabled
                        ? <ToggleRight size={20} className="text-green-600" />
                        : <ToggleLeft size={20} className="text-muted-foreground" />
                      }
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(rule.id)}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default SuperAdminAutomationPage;
