
import React from 'react';
import { Helmet } from 'react-helmet';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const MentionsLegalesPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F5] pt-24 lg:pt-28">
      <Helmet>
        <title>Mentions Légales | CPI Immobilier</title>
        <meta name="description" content="Mentions légales du site CPI Immobilier, programme d'habitat pour les enseignants du Sénégal." />
        <link rel="canonical" href="https://cpi-chues.com/mentions-legales" />
        <meta name="robots" content="noindex, follow" />
        <meta name="keywords" content="mentions légales CPI Immobilier, éditeur site CPI Sénégal, hébergeur Hostinger CPI, directrice publication CPI" />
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
            { '@type': 'ListItem', position: 2, name: 'Mentions Légales', item: 'https://cpi-chues.com/mentions-legales' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: 'Mentions Légales — CPI Immobilier',
          url: 'https://cpi-chues.com/mentions-legales',
          description: 'Mentions légales du site CPI Immobilier — programme immobilier pour enseignants du Sénégal. Éditeur, hébergeur et responsable de publication.',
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
            Mentions Légales
          </h1>
          <p className="text-white/80 text-lg">
            Informations juridiques concernant l'éditeur et l'hébergement du site.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-grow container-custom max-w-4xl py-12 md:py-16 space-y-8">
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">1. Éditeur du site</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p><strong>Raison sociale :</strong> Compagnie de Promotion Immobilière (CPI) SARL</p>
            <p><strong>Adresse :</strong> Ngor, Lot N°8 à côté de la station Shell, Dakar, Sénégal</p>
            <p><strong>Téléphone :</strong> +221 33 820 25 07 / +221 33 809 76 00</p>
            <p><strong>Email :</strong> <a href="mailto:cpi@cpi-immobilier.com" className="text-[#D38918] hover:underline">cpi@cpi-immobilier.com</a></p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">2. Hébergeur</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>Ce site est hébergé par <strong>Hostinger International Ltd.</strong></p>
            <p><strong>Adresse :</strong> 61 Lordou Vironos Street, 6023 Larnaca, Chypre</p>
            <p><strong>Site web :</strong> <a href="https://www.hostinger.com" target="_blank" rel="noopener noreferrer" className="text-[#D38918] hover:underline">www.hostinger.com</a></p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">3. Responsable de publication</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p><strong>Directrice de la publication :</strong> Mme Aminata Sall SY, Directrice Générale de CPI SARL.</p>
            <p>L'équipe éditoriale s'efforce de garantir l'exactitude et la mise à jour des informations diffusées sur ce site, dont elle se réserve le droit de corriger le contenu, à tout moment et sans préavis.</p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">4. Propriété intellectuelle</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              L'ensemble de ce site relève de la législation sénégalaise et internationale sur le droit d'auteur et la propriété intellectuelle. Tous les droits de reproduction sont réservés, y compris pour les documents téléchargeables et les représentations iconographiques et photographiques.
            </p>
            <p>
              La reproduction de tout ou partie de ce site sur un support électronique quel qu'il soit est formellement interdite sauf autorisation expresse du directeur de la publication.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">5. Limitation de responsabilité</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              CPI Immobilier s'efforce d'assurer au mieux de ses possibilités, l'exactitude et la mise à jour des informations diffusées sur ce site. Toutefois, CPI Immobilier ne peut garantir l'exactitude, la précision ou l'exhaustivité des informations mises à la disposition sur ce site.
            </p>
            <p>
              En conséquence, CPI Immobilier décline toute responsabilité pour toute interruption du site, survenance de bogues, ou pour tout dommage résultant d'une intrusion frauduleuse d'un tiers ayant entraîné une modification des informations mises à la disposition sur le site.
            </p>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default MentionsLegalesPage;
