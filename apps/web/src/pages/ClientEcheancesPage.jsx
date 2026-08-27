
import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { CreditCard, Phone, Mail, Globe, MapPin, ArrowRight, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from '@/contexts/AuthContext.jsx';
import pb from '@/lib/pocketbaseClient.js';
import { bankForDossier } from '@/lib/partnerBanks.js';

const ClientEcheancesPage = () => {
  const { currentUser } = useAuth();
  const [bank, setBank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      let registration = null;
      if (currentUser?.id) {
        registration = await pb
          .collection('registrations')
          .getFirstListItem(`userId="${currentUser.id}"`, { $autoCancel: false })
          .catch(() => null);
      }
      if (alive) {
        setBank(bankForDossier(registration || {}));
        setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [currentUser?.id]);

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      <Helmet>
        <title>Votre Échéancier | CPI Immobilier</title>
      </Helmet>

      <div className="space-y-2 border-b border-border pb-6">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight text-balance">
          Votre Échéancier
        </h1>
        <p className="text-muted-foreground text-lg">
          Gestion de votre plan de remboursement
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-20 text-muted-foreground">
          <Loader2 className="animate-spin" size={22} />
          <span>Chargement de vos informations bancaires…</span>
        </div>
      ) : (
        <Card className="shadow-sm border-border overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100/50 border-b border-border">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center">
                <CreditCard className="text-white" size={24} />
              </div>
              Gestion par votre banque partenaire
            </CardTitle>
            <CardDescription className="text-base mt-2">
              Votre échéancier de remboursement est géré directement par{' '}
              <span className="font-semibold text-foreground">{bank.name}</span>.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            <div className="bg-blue-50/50 border border-blue-200 rounded-lg p-6">
              <p className="text-foreground leading-relaxed">
                Pour consulter vos mensualités, votre calendrier de remboursement et le capital
                restant dû, veuillez contacter votre conseiller bancaire ou accéder à votre espace
                client bancaire.
              </p>
            </div>

            {bank.unknown || !bank.phone ? (
              /* Banque du dossier inconnue du répertoire, ou coordonnées non renseignées */
              <div className="space-y-3">
                <h3 className="text-lg font-bold text-foreground">Coordonnées — {bank.name}</h3>
                <p className="text-muted-foreground">
                  Les coordonnées détaillées de votre banque partenaire vous ont été communiquées
                  lors de la signature de votre contrat de crédit. Votre conseiller CPI Immobilier
                  peut également vous les rappeler à tout moment.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-foreground">Coordonnées — {bank.name}</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Phone className="text-primary" size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-muted-foreground">Téléphone</p>
                      <a
                        href={bank.phoneHref}
                        className="text-foreground font-semibold hover:text-primary transition-colors break-all"
                      >
                        {bank.phone}
                      </a>
                    </div>
                  </div>

                  <div className="flex gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Mail className="text-primary" size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-muted-foreground">Email</p>
                      <a
                        href={`mailto:${bank.email}`}
                        className="text-foreground font-semibold hover:text-primary transition-colors break-all"
                      >
                        {bank.email}
                      </a>
                    </div>
                  </div>

                  <div className="flex gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Globe className="text-primary" size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-muted-foreground">Site Web</p>
                      <a
                        href={bank.site}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-foreground font-semibold hover:text-primary transition-colors break-all"
                      >
                        {bank.siteLabel}
                      </a>
                    </div>
                  </div>

                  <div className="flex gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <MapPin className="text-primary" size={20} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-muted-foreground">Adresse</p>
                      <p className="text-foreground font-semibold">{bank.address}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-6 border-t border-border space-y-4">
              <h3 className="text-lg font-bold text-foreground">Besoin d'aide ?</h3>
              <p className="text-muted-foreground">
                Si vous avez des questions concernant votre crédit ou votre échéancier, notre équipe
                CPI Immobilier est également disponible pour vous assister.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button asChild className="gap-2">
                  <a href="/contact">
                    Contacter CPI Immobilier <ArrowRight size={18} />
                  </a>
                </Button>
                {bank.site && !bank.unknown && (
                  <Button variant="outline" asChild className="gap-2">
                    <a href={bank.site} target="_blank" rel="noopener noreferrer">
                      Visiter {bank.name} <ArrowRight size={18} />
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ClientEcheancesPage;
