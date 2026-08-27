
import React from 'react';
import { Helmet } from 'react-helmet';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const CguPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F5] pt-24 lg:pt-28">
      <Helmet>
        <title>Conditions Générales d'Utilisation | CPI Immobilier</title>
        <meta name="description" content="Conditions générales d'utilisation du site de la Compagnie de Promotion Immobilière." />
        <link rel="canonical" href="https://cpi-chues.com/cgu" />
        <meta name="robots" content="noindex, follow" />
        <meta name="keywords" content="conditions générales utilisation CPI, CGU programme CHUES, règles plateforme CPI immobilier Sénégal" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:image" content="https://cpi-chues.com/logos/cpi-logo.png" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:image" content="https://cpi-chues.com/logos/cpi-logo.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: "CGU", item: 'https://cpi-chues.com/cgu' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: "Conditions Générales d'Utilisation — CPI Immobilier",
          url: 'https://cpi-chues.com/cgu',
          description: "Conditions générales d'utilisation du site CPI Immobilier — programme immobilier pour enseignants du Sénégal.",
          publisher: { '@type': 'Organization', name: 'CPI Immobilier Sénégal', url: 'https://cpi-chues.com' },
          inLanguage: 'fr-SN',
        })}</script>
      </Helmet>
      
      <Header />

      {/* Hero Header */}
      <section className="bg-[#1400FF] text-white py-16 md:py-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-[#D38918] via-transparent to-transparent" />
        <div className="container-custom relative z-10 text-center max-w-3xl mx-auto">
          <h1 className="text-3xl md:text-5xl font-bold font-display mb-4">
            Conditions Générales d'Utilisation
          </h1>
          <p className="text-white/80 text-lg">
            Règles et modalités régissant l'utilisation de nos services.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-grow container-custom max-w-4xl py-12 md:py-16 space-y-8">
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">1. Objet</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Les présentes Conditions Générales d'Utilisation (CGU) ont pour objet de définir les modalités et conditions dans lesquelles la Compagnie de Promotion Immobilière (CPI SARL) met à disposition de ses utilisateurs son site web et ses services associés (réservation de biens, suivi de chantier, interface client).
            </p>
            <p>
              Toute connexion ou utilisation de notre site implique l'acceptation sans réserve des présentes CGU par l'utilisateur.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">2. Accès au service</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Le site est accessible gratuitement à tout utilisateur disposant d'un accès à internet. Tous les coûts afférents à l'accès au service (matériel informatique, logiciels, connexion internet, etc.) sont à la charge de l'utilisateur.
            </p>
            <p>
              Certaines sections du site (comme l'espace client) nécessitent une inscription préalable et l'utilisation d'identifiants de connexion personnels et confidentiels.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">3. Responsabilités de l'utilisateur</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>L'utilisateur s'engage à :</p>
            <ul className="list-disc pl-6 space-y-1 mt-2">
              <li>Fournir des informations exactes, à jour et complètes lors de son inscription.</li>
              <li>Conserver la confidentialité de ses identifiants de connexion.</li>
              <li>Ne pas utiliser le site à des fins illicites ou interdites par les présentes CGU.</li>
              <li>Ne pas perturber ou tenter de perturber le bon fonctionnement du site (virus, requêtes massives, etc.).</li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">4. Propriété intellectuelle</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Les marques, logos, signes et tout autre contenu du site (textes, images, sons) font l'objet d'une protection par le Code de la propriété intellectuelle et plus particulièrement par le droit d'auteur.
            </p>
            <p>
              L'utilisateur doit solliciter l'autorisation préalable du site pour toute reproduction, publication ou copie des différents contenus.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">5. Limitation de responsabilité</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              CPI Immobilier ne saurait être tenu responsable des dommages directs ou indirects, matériels ou immatériels, résultant de l'accès ou de l'utilisation du site, ou de l'impossibilité d'y accéder, quelles qu'en soient les causes (maintenance, panne technique, force majeure).
            </p>
            <p>
              Les informations immobilières, prix et disponibilités affichés sur le site sont fournis à titre indicatif et ne constituent pas une offre contractuelle définitive avant la signature d'un acte officiel.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">6. Modification des conditions</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              CPI Immobilier se réserve le droit de modifier unilatéralement et à tout moment le contenu des présentes CGU pour les adapter aux évolutions du site et/ou de la réglementation. Il est conseillé à l'utilisateur de se référer régulièrement à la dernière version des CGU.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">7. Résiliation</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              CPI Immobilier se réserve le droit de suspendre ou de supprimer l'accès à l'espace client d'un utilisateur, sans préavis ni indemnité, en cas de non-respect des présentes CGU ou d'utilisation frauduleuse du compte.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">8. Droit applicable et juridiction</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Les présentes Conditions Générales d'Utilisation sont soumises au droit sénégalais.
            </p>
            <p>
              En cas de litige relatif à l'interprétation, la validité ou l'exécution des présentes CGU, et à défaut de résolution amiable, les tribunaux compétents de Dakar seront seuls compétents.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">9. Contact</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>Pour tout signalement de contenu ou d'activités illicites, ou pour toute question relative aux présentes CGU, l'utilisateur peut contacter l'éditeur à l'adresse :</p>
            <p>
              <a href="mailto:cpi@cpi-immobilier.com" className="text-[#D38918] hover:underline font-medium">cpi@cpi-immobilier.com</a>
            </p>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default CguPage;
