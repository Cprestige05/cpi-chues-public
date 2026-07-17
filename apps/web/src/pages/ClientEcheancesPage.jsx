
import React from 'react';
import { Helmet } from 'react-helmet';
import { CreditCard, Phone, Mail, Globe, MapPin, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const ClientEcheancesPage = () => {
  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      <Helmet>
        <title>Votre Échéancier CBAO | CPI Immobilier</title>
      </Helmet>

      <div className="space-y-2 border-b border-border pb-6">
        <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight text-balance">
          Votre Échéancier CBAO
        </h1>
        <p className="text-muted-foreground text-lg">
          Gestion de votre plan de remboursement
        </p>
      </div>

      <Card className="shadow-sm border-border overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100/50 border-b border-border">
          <CardTitle className="flex items-center gap-3 text-xl">
            <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center">
              <CreditCard className="text-white" size={24} />
            </div>
            Gestion par la CBAO
          </CardTitle>
          <CardDescription className="text-base mt-2">
            Votre échéancier de remboursement est géré directement par la CBAO Groupe Attijariwafa Bank
          </CardDescription>
        </CardHeader>
        <CardContent className="p-8 space-y-6">
          <div className="bg-blue-50/50 border border-blue-200 rounded-lg p-6">
            <p className="text-foreground leading-relaxed">
              Pour consulter vos mensualités, votre calendrier de remboursement et le capital restant dû, veuillez contacter votre conseiller CBAO ou accéder à votre espace client bancaire.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-foreground">Coordonnées CBAO</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Phone className="text-primary" size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted-foreground">Téléphone</p>
                  <a 
                    href="tel:+221338890000" 
                    className="text-foreground font-semibold hover:text-primary transition-colors break-all"
                  >
                    +221 33 889 00 00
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
                    href="mailto:contact@cbao.sn" 
                    className="text-foreground font-semibold hover:text-primary transition-colors break-all"
                  >
                    contact@cbao.sn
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
                    href="https://www.cbao.sn" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-foreground font-semibold hover:text-primary transition-colors break-all"
                  >
                    www.cbao.sn
                  </a>
                </div>
              </div>

              <div className="flex gap-4 p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <MapPin className="text-primary" size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted-foreground">Adresse</p>
                  <p className="text-foreground font-semibold">
                    Dakar, Sénégal
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-border space-y-4">
            <h3 className="text-lg font-bold text-foreground">Besoin d'aide ?</h3>
            <p className="text-muted-foreground">
              Si vous avez des questions concernant votre crédit ou votre échéancier, notre équipe CPI Immobilier est également disponible pour vous assister.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button 
                asChild
                className="gap-2"
              >
                <a href="/contact">
                  Contacter CPI Immobilier <ArrowRight size={18} />
                </a>
              </Button>
              <Button 
                variant="outline"
                asChild
                className="gap-2"
              >
                <a href="https://www.cbao.sn" target="_blank" rel="noopener noreferrer">
                  Visiter CBAO <ArrowRight size={18} />
                </a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ClientEcheancesPage;
