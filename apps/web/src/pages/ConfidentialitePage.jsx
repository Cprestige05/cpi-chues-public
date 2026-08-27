
import React from 'react';
import { Helmet } from 'react-helmet';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const ConfidentialitePage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F5] pt-24 lg:pt-28">
      <Helmet>
        <title>Politique de Confidentialité | CPI Immobilier</title>
        <meta name="description" content="Politique de confidentialité et gestion des données personnelles chez CPI Immobilier." />
        <link rel="canonical" href="https://cpi-chues.com/confidentialite" />
        <meta name="robots" content="noindex, follow" />
        <meta name="keywords" content="politique confidentialité CPI, données personnelles CPI Immobilier, protection données Sénégal, RGPD Sénégal immobilier" />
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
            { '@type': 'ListItem', position: 2, name: 'Politique de Confidentialité', item: 'https://cpi-chues.com/confidentialite' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: 'Politique de Confidentialité — CPI Immobilier',
          url: 'https://cpi-chues.com/confidentialite',
          description: 'Politique de confidentialité et protection des données personnelles chez CPI Immobilier Sénégal.',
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
            Politique de Confidentialité
          </h1>
          <p className="text-white/80 text-lg">
            Notre engagement pour la protection de vos données personnelles.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-grow container-custom max-w-4xl py-12 md:py-16 space-y-8">
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">1. Introduction</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              La Compagnie de Promotion Immobilière (CPI) accorde une grande importance à la protection de la vie privée et des données personnelles de ses utilisateurs. Cette politique vise à vous informer sur la manière dont nous collectons, utilisons et protégeons vos données lors de l'utilisation de notre plateforme en ligne.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">2. Données collectées</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-4 leading-relaxed">
            <p>Nous pouvons être amenés à collecter les types de données suivants :</p>
            <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
              <li><strong>Données d'identification :</strong> Nom, prénom, date de naissance, profession.</li>
              <li><strong>Coordonnées :</strong> Adresse email, numéro de téléphone, adresse postale.</li>
              <li><strong>Données professionnelles et financières :</strong> Bulletin de salaire, capacité de remboursement (dans le cadre strict du montage de dossier de financement).</li>
              <li><strong>Données de navigation :</strong> Adresse IP, type de navigateur, pages visitées, temps passé sur le site.</li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">3. Utilisation des données</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-4 leading-relaxed">
            <p>Vos données personnelles sont principalement utilisées pour :</p>
            <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
              <li>Le traitement de vos demandes de réservation (parcelles ou villas).</li>
              <li>La constitution et le suivi de vos dossiers de financement auprès de nos banques partenaires.</li>
              <li>La communication concernant l'avancement de vos projets immobiliers.</li>
              <li>L'amélioration continue de nos services et de votre expérience de navigation.</li>
              <li>L'envoi de notifications importantes ou d'offres commerciales (si vous y avez consenti).</li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">4. Protection des données</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Nous mettons en œuvre des mesures de sécurité techniques et organisationnelles appropriées pour protéger vos données contre tout accès non autorisé, altération, divulgation ou destruction.
            </p>
            <p>
              Vos données sensibles (notamment financières et documents d'identité) sont stockées de manière sécurisée et ne sont accessibles qu'au personnel habilité en charge du traitement de votre dossier.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">5. Droits de l'utilisateur</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>Conformément à la législation en vigueur sur la protection des données (notamment la loi sénégalaise sur les données à caractère personnel), vous disposez des droits suivants :</p>
            <ul className="list-disc pl-6 space-y-1 text-muted-foreground mt-2">
              <li><strong>Droit d'accès :</strong> Obtenir une copie de vos données personnelles.</li>
              <li><strong>Droit de rectification :</strong> Corriger vos données inexactes ou incomplètes.</li>
              <li><strong>Droit à l'oubli :</strong> Demander l'effacement de vos données sous certaines conditions.</li>
              <li><strong>Droit d'opposition :</strong> Vous opposer au traitement de vos données pour des motifs légitimes.</li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">6. Cookies</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>
              Notre site utilise des cookies pour améliorer votre expérience de navigation, analyser le trafic et personnaliser le contenu.
            </p>
            <p>
              Vous pouvez configurer votre navigateur pour refuser les cookies ou vous alerter lorsqu'ils sont envoyés. Cependant, certaines fonctionnalités de notre plateforme nécessitent l'utilisation de cookies pour fonctionner correctement (comme la connexion à votre espace client).
            </p>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-[#1400FF] font-bold">7. Contact</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground space-y-2 leading-relaxed">
            <p>Pour toute question concernant notre politique de confidentialité ou pour exercer vos droits, vous pouvez nous contacter :</p>
            <p><strong>Par email :</strong> <a href="mailto:cpi@cpi-immobilier.com" className="text-[#D38918] hover:underline">cpi@cpi-immobilier.com</a></p>
            <p><strong>Par courrier :</strong> CPI SARL, Ngor, Lot N°8 à côté de la station Shell, Dakar, Sénégal.</p>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
};

export default ConfidentialitePage;
