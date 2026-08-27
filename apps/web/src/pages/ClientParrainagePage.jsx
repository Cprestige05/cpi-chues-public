
import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Share2, Gift, Copy, Users, CheckCircle2, Clock, Star, Trophy, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { logDebug } from '@/lib/debugUtils.js';
import pb from '@/lib/pocketbaseClient.js';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

// Statuts considérés comme "validés" → prime déclenchée
const VALID_STATUSES = ['Validé CPI', 'Accord CBAO', 'Transmis à la CBAO', 'Approuvé CBAO',
  'Contrat signé — documents déposés', 'Signé', 'Commande créée', 'Construction en cours',
  'valide', 'commande', 'livre'];

const ClientParrainagePage = () => {
  const { currentUser } = useAuth();
  const [filleuls,     setFilleuls]     = useState([]);
  const [commissions,  setCommissions]  = useState([]); // parrainage_commissions réelles
  const [primeConfig,  setPrimeConfig]  = useState(100000); // montant par défaut
  const [loading,      setLoading]      = useState(true);

  useEffect(() => {
    logDebug('ClientParrainagePage', 'Component mounted', { userId: currentUser?.id });

    const fetchAll = async () => {
      if (!currentUser?.id) { setLoading(false); return; }
      const referralCode = currentUser?.referral_code
        ? currentUser.referral_code
        : `REF-${currentUser.id.substring(0, 6).toUpperCase()}`;
      const userEmail = currentUser?.email || '';

      try {
        const [records, commRecs, settingsRec] = await Promise.all([
          // Filleuls inscrits avec ce code de parrainage
          pb.collection('registrations').getFullList({
            filter: `parrain_code = "${referralCode}"`,
            expand: 'user_id',
            sort: '-created',
            $autoCancel: false,
          }).catch(() => []),

          // Commissions réelles dans parrainage_commissions
          userEmail ? pb.collection('parrainage_commissions').getFullList({
            filter: `parrainEmail = "${userEmail}"`,
            sort: '-created',
            $autoCancel: false,
          }).catch(() => []) : Promise.resolve([]),

          // Montant prime configurable depuis app_settings
          pb.collection('app_settings').getFirstListItem('key = "prime_parrainage"', {
            $autoCancel: false,
          }).catch(() => null),
        ]);

        setFilleuls(records);
        setCommissions(commRecs);
        if (settingsRec?.value) setPrimeConfig(Number(settingsRec.value) || 100000);
      } catch (err) {
        logDebug('ClientParrainagePage', 'Could not fetch data', err);
        setFilleuls([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [currentUser]);

  // Generate canonical referral code: REF-XXXXXX (first 6 chars of userId)
  const referralCode = currentUser?.referral_code
    ? currentUser.referral_code
    : `REF-${(currentUser?.id || 'INVITE').substring(0, 6).toUpperCase()}`;
  // Always use canonical production domain for the shareable link
  const referralLink = `https://cpi-chues.com/inscription?ref=${referralCode}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    toast.success("Lien copié dans le presse-papier !");
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'CPI Immobilier — Rejoignez-nous !',
          text: `Investissez dans l'immobilier avec CPI. Utilisez mon code parrain : ${referralCode}`,
          url: referralLink,
        });
      } catch {
        handleCopy();
      }
    } else {
      handleCopy();
    }
  };

  const validatedFilleuls = filleuls.filter(f => VALID_STATUSES.includes(f.status));
  const pendingFilleuls = filleuls.filter(f => !VALID_STATUSES.includes(f.status));
  // Conversions = filleuls who have paid at least once (montant_verse > 0 or payments_count > 0)
  const convertedFilleuls = filleuls.filter(f =>
    (f.montant_verse && f.montant_verse > 0) ||
    (f.payments_count && f.payments_count > 0) ||
    ['commande', 'livre'].includes(f.status)
  );
  // Si des commissions réelles existent, utiliser leur total ; sinon estimation par filleul validé
  const totalCommissionsPaid = commissions
    .filter(c => c.status === 'Payée')
    .reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const totalPrimes = commissions.length > 0
    ? totalCommissionsPaid
    : validatedFilleuls.length * primeConfig;

  const getFilleulName = (f) => {
    if (f.expand?.user_id) {
      const u = f.expand.user_id;
      return u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || 'Client';
    }
    return f.nom_prenom || f.prenom_nom || `Filleul #${f.id.slice(0, 6)}`;
  };

  const getFilleulStatus = (status) => {
    if (VALID_STATUSES.includes(status)) {
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 gap-1"><CheckCircle2 size={11}/>Validé</Badge>;
    }
    if (['en_cours', 'En cours', 'en cours'].includes(status)) {
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200 gap-1"><Clock size={11}/>En cours</Badge>;
    }
    return <Badge variant="outline" className="gap-1"><Clock size={11}/>{status || 'Nouveau'}</Badge>;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Helmet>
        <title>Parrainage | CPI Immobilier</title>
      </Helmet>

      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Programme de Parrainage</h1>
        <p className="text-muted-foreground mt-2">Invitez vos proches et gagnez des récompenses exclusives.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border shadow-sm bg-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Users size={22} className="text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total filleuls</p>
              <p className="text-2xl font-bold text-foreground">{loading ? '—' : filleuls.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm bg-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
              <CheckCircle2 size={22} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Filleuls validés</p>
              <p className="text-2xl font-bold text-emerald-600">{loading ? '—' : validatedFilleuls.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm bg-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
              <Star size={22} className="text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Conversions (ayant payé)</p>
              <p className="text-2xl font-bold text-blue-600">{loading ? '—' : convertedFilleuls.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm bg-[#1400FF] text-white">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <Trophy size={22} className="text-[#D38918]" />
            </div>
            <div>
              <p className="text-sm text-white/80">Commissions acquises</p>
              <p className="text-xl font-bold text-[#D38918]">{loading ? '—' : totalPrimes.toLocaleString('fr-SN')} XOF</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Lien de parrainage */}
          <Card className="border-border shadow-sm overflow-hidden relative hover:shadow-md transition-shadow">
            <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
              <Gift size={120} />
            </div>
            <CardHeader className="pb-2">
              <CardTitle className="text-2xl text-primary">Partagez votre lien</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 relative z-10">
              <p className="text-foreground">
                Faites découvrir CPI Immobilier à votre entourage. Pour chaque filleul qui <strong>valide son dossier</strong>, vous recevrez une prime exceptionnelle de{' '}
                <span className="font-bold text-[#1400FF]">{primeConfig.toLocaleString('fr-SN')} XOF</span>.
              </p>

              <div className="bg-muted p-4 rounded-xl border border-border flex items-center gap-3">
                <input
                  type="text"
                  value={referralLink}
                  readOnly
                  className="flex-1 bg-transparent border-none outline-none text-sm font-medium text-foreground"
                />
                <Button onClick={handleCopy} variant="secondary" className="shrink-0 gap-2">
                  <Copy size={16} /> Copier
                </Button>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Button onClick={handleShare} className="gap-2 flex-1">
                  <Share2 size={16} /> Partager le lien
                </Button>
                <div className="flex items-center gap-2 bg-muted/50 px-4 py-2 rounded-lg text-sm">
                  <Star size={16} className="text-[#D38918]" />
                  <span>Code : <strong>{referralCode}</strong></span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-border/50">
                {[
                  { step: '1', label: 'Partagez le lien' },
                  { step: '2', label: 'Votre filleul s\'inscrit' },
                  { step: '3', label: 'Recevez votre prime' },
                ].map(({ step, label }) => (
                  <div key={step} className="text-center">
                    <div className="mx-auto w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-2 font-bold">{step}</div>
                    <p className="text-sm font-medium">{label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Tableau des filleuls */}
          <Card className="border-border shadow-sm bg-white">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="text-lg">Historique de vos filleuls</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center text-muted-foreground text-sm">Chargement...</div>
              ) : filleuls.length === 0 ? (
                <div className="p-10 text-center text-muted-foreground flex flex-col items-center gap-3">
                  <Users size={40} className="opacity-20" />
                  <p className="font-medium">Aucun filleul pour l'instant</p>
                  <p className="text-sm max-w-xs">Partagez votre lien pour commencer à parrainer et gagner des primes.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/30 border-b border-border">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Filleul</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date inscription</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Statut dossier</th>
                        <th className="px-4 py-3 text-left font-medium text-muted-foreground">Prime</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filleuls.map((f, i) => {
                        const isValidated = VALID_STATUSES.includes(f.status);
                        return (
                          <tr key={f.id} className={`border-b border-border/50 hover:bg-muted/10 transition-colors ${i % 2 === 0 ? '' : 'bg-muted/5'}`}>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                                  {getFilleulName(f)[0]?.toUpperCase() || 'F'}
                                </div>
                                <span className="font-medium">{getFilleulName(f)}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">
                              {f.created ? format(new Date(f.created), 'dd MMM yyyy', { locale: fr }) : '—'}
                            </td>
                            <td className="px-4 py-3">
                              {getFilleulStatus(f.status)}
                            </td>
                            <td className="px-4 py-3">
                              {isValidated ? (
                                <span className="font-bold text-emerald-600">+ {primeConfig.toLocaleString('fr-SN')} XOF</span>
                              ) : (
                                <span className="text-muted-foreground text-xs">En attente de validation</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Colonne droite */}
        <div className="space-y-6">
          <Card className="border-border shadow-sm bg-primary text-primary-foreground">
            <CardContent className="p-6 text-center space-y-4">
              <Trophy className="w-12 h-12 mx-auto text-[#D38918]" />
              <h3 className="text-xl font-bold">Vos Primes</h3>
              <div className="text-3xl font-extrabold pb-2 text-[#D38918]">
                {loading ? '—' : totalPrimes.toLocaleString('fr-SN')}
                <span className="text-lg ml-1">XOF</span>
              </div>
              <div className="text-sm opacity-90 border-t border-primary-foreground/20 pt-4 space-y-1">
                <p>{validatedFilleuls.length} filleul(s) validé(s)</p>
                {commissions.length > 0 ? (
                  <p>{commissions.filter(c => c.status === 'Payée').length} commission(s) payée(s)</p>
                ) : (
                  <p>× {primeConfig.toLocaleString('fr-SN')} XOF / filleul</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm bg-white">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-bold text-foreground">Conditions du programme</h3>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {[
                  'La prime est versée dès que votre filleul valide son dossier.',
                  'Il n\'y a pas de limite au nombre de filleuls que vous pouvez parrainer.',
                  'Le lien doit être utilisé lors de l\'inscription.',
                  'Contactez-nous pour recevoir votre prime.',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" className="w-full gap-2 mt-2">
                <a href="/contact">
                  Nous contacter <ArrowRight size={16} />
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ClientParrainagePage;
