
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin, Home, ShieldCheck, Clock, CreditCard, CheckCircle2,
  ArrowRight, Phone, MessageCircle, Mail, Calculator
} from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import pb from '@/lib/pocketbaseClient.js';

const PARCELLES = {
  200: 6500000,
  225: 7300000
};

const VILLAS = {
  'F3_A': { label: 'Villa F3 A (87 m²)', prix: 29700000 },
  'F3_B': { label: 'Villa F3 B (89 m²)', prix: 31500000 },
  'F4_C': { label: 'Villa F4 C (126 m²)', prix: 35400000 },
  'F4_D': { label: 'Villa F4 D (161 m²)', prix: 48200000 }
};

const ParcelleConstructionPage = () => {
  const [simParcelle, setSimParcelle] = useState(200);
  const [simVilla, setSimVilla] = useState('F4_C');
  const [simApport, setSimApport] = useState(10);
  const [simDuree, setSimDuree] = useState(20);
  const [pageImages, setPageImages] = useState({}); // { hero_background, step1_image, step2_image }

  useEffect(() => {
    pb.collection('pages_content').getFullList({
      filter: 'page_name = "parcelle_construction"',
      $autoCancel: false,
    }).then(recs => {
      const m = {};
      recs.forEach(r => { if (r.image_url) m[r.section_name] = r.image_url; });
      setPageImages(m);
    }).catch(() => {});
  }, []);

  const parcellePrice = PARCELLES[simParcelle];
  const constructionPrice = VILLAS[simVilla].prix;
  const totalCost = parcellePrice + constructionPrice;
  const apportAmount = (totalCost * simApport) / 100;
  const loanAmount = totalCost - apportAmount;
  
  // Exact CBAO Calculation
  const txMensuel = (6.8 / 100) / 12; // taux CBAO préférentiel CPI
  const nMois = simDuree * 12;
  const monthlyPayment = Math.round((loanAmount * txMensuel * Math.pow(1 + txMensuel, nMois)) / (Math.pow(1 + txMensuel, nMois) - 1));

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('fr-SN', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(value);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Helmet>
        <title>Parcelle + Construction enseignants Thiès | CPI</title>
        <meta name="description" content="Parcelle viabilisée + construction à Ngolfagnick, Thiès. Construisez à votre rythme, titre foncier individuel, financement CBAO. Pour enseignants CHUES." />
        <link rel="canonical" href="https://cpi-chues.com/parcelle-construction" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta name="keywords" content="parcelle construction enseignant Thiès, terrain constructible enseignant Sénégal, autoconstruction programme CHUES, terrain viabilisé Ngolfagnick, achat terrain enseignant Sénégal, construction villa enseignant Thiès, financement CBAO terrain construction, titre foncier terrain Thiès, lot constructible enseignant Sénégal, investissement terrain fonctionnaire Sénégal, programme parcelle construction CPI, terrain enseignant Dakar, terrain enseignant Ziguinchor, terrain enseignant Kaolack" />
        <meta property="og:title" content="Parcelle + Construction pour enseignants — CPI Immobilier" />
        <meta property="og:description" content="Achetez votre terrain viabilisé à Thiès et construisez à votre rythme. Titre foncier garanti, financement CBAO pour enseignants du Sénégal." />
        <meta property="og:url" content="https://cpi-chues.com/parcelle-construction" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1777296506/ChatGPT_Image_21_avr._2026_16_24_20_cdw7zw.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Parcelle + Construction pour enseignants — CPI CHUES Thiès" />
        <meta property="og:locale" content="fr_SN" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Parcelle + Construction pour enseignants — CPI Immobilier" />
        <meta name="twitter:description" content="Terrain viabilisé à Thiès + construction à votre rythme. Financement CBAO, titre foncier." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1777296506/ChatGPT_Image_21_avr._2026_16_24_20_cdw7zw.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Parcelles viabilisées', item: 'https://cpi-chues.com/parcelles' },
            { '@type': 'ListItem', position: 3, name: 'Parcelle + Construction', item: 'https://cpi-chues.com/parcelle-construction' },
          ],
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'LandLot',
          name: 'Parcelles viabilisées + Construction — Ngolfagnick, Thiès',
          description: 'Lots viabilisés à Ngolfagnick, Thiès avec eau, électricité et titre foncier individuel. Construction personnalisée possible à votre rythme.',
          url: 'https://cpi-chues.com/parcelle-construction',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Ngolfagnick',
            addressLocality: 'Thiès',
            addressRegion: 'Thiès',
            addressCountry: 'SN',
          },
          geo: { '@type': 'GeoCoordinates', latitude: 14.79, longitude: -16.93 },
          amenityFeature: [
            { '@type': 'LocationFeatureSpecification', name: 'Viabilisation complète (eau, électricité)', value: true },
            { '@type': 'LocationFeatureSpecification', name: 'Titre foncier individuel', value: true },
            { '@type': 'LocationFeatureSpecification', name: 'Financement CBAO disponible', value: true },
          ],
          provider: {
            '@type': 'Organization',
            name: 'CPI — Compagnie Prestige Immobilier',
            url: 'https://cpi-chues.com',
          },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: 'Parcelle + Construction personnalisée — CPI CHUES',
          description: 'Achetez votre terrain viabilisé à Ngolfagnick, Thiès et construisez votre villa à votre rythme. Financement CBAO disponible, titre foncier individuel garanti.',
          url: 'https://cpi-chues.com/parcelle-construction',
          image: 'https://cpi-chues.com/logos/cpi-logo.png',
          brand: { '@type': 'Organization', name: 'CPI — Compagnie Prestige Immobilier' },
          offers: [
            {
              '@type': 'Offer',
              name: 'Parcelle 200 m² — Ngolfagnick Thiès',
              price: '8500000',
              priceCurrency: 'XOF',
              availability: 'https://schema.org/InStock',
              url: 'https://cpi-chues.com/parcelle-construction',
              seller: { '@type': 'Organization', name: 'CPI — Compagnie Prestige Immobilier' },
            },
            {
              '@type': 'Offer',
              name: 'Parcelle 225 m² (angle) — Ngolfagnick Thiès',
              price: '9800000',
              priceCurrency: 'XOF',
              availability: 'https://schema.org/InStock',
              url: 'https://cpi-chues.com/parcelle-construction',
              seller: { '@type': 'Organization', name: 'CPI — Compagnie Prestige Immobilier' },
            },
          ],
          audience: { '@type': 'Audience', audienceType: "Enseignants membres CHUES, fonctionnaires de l'éducation nationale du Sénégal" },
        })}</script>
      </Helmet>

      <Header />

      <main className="flex-grow" style={{ paddingTop: '68px' }}>
        {/* HERO SECTION */}
        <section className="relative py-24 md:py-32 overflow-hidden bg-[#1A0808] text-white">
          {pageImages['hero_background'] && (
            <div className="absolute inset-0 bg-cover bg-center opacity-20 mix-blend-overlay"
              style={{ backgroundImage: `url(${pageImages['hero_background']})` }}></div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#1A0808] via-[#1A0808]/90 to-transparent"></div>
          
          <div className="container-custom relative z-10">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#C8A96E]/20 text-[#C8A96E] font-bold text-sm mb-6 border border-[#C8A96E]/30">
                <ShieldCheck size={16} /> Parcours flexible pour enseignants
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-6 leading-tight">
                Votre maison en <span className="text-[#C8A96E]">deux étapes</span>
              </h1>
              <p className="text-xl text-white/80 mb-10 leading-relaxed">
                Achetez votre parcelle aujourd'hui. Construisez demain avec CPI. Sécurisez votre foncier maintenant et planifiez la construction à votre rythme.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to="/reserve-parcelle" className="bg-[#C8A96E] hover:bg-[#B09050] text-[#280500] font-bold rounded-lg text-lg px-8 py-4 transition-colors">
                  Je réserve ma parcelle d'abord
                </Link>
                <Link to="/programmes" className="bg-transparent border-2 border-white text-white hover:bg-white/10 font-bold rounded-lg text-lg px-8 py-4 transition-colors">
                  Je veux une villa complète
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* TIMELINE SECTION */}
        <section className="py-20 bg-muted/30">
          <div className="container-custom">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-4">Un parcours maîtrisé</h2>
              <p className="text-muted-foreground text-lg">Séparez l'acquisition du terrain et la construction pour alléger votre budget mensuel.</p>
            </div>

            <div className="max-w-5xl mx-auto relative">
              <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-1 bg-border -translate-x-1/2"></div>
              
              {/* Step 1 */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="relative flex flex-col md:flex-row items-center justify-between mb-16"
              >
                <div className="md:w-5/12 mb-8 md:mb-0 md:text-right pr-0 md:pr-8">
                  <h3 className="text-2xl font-bold text-[#8B1A1A] mb-2">Étape 1 : Acquisition Parcelle</h3>
                  <p className="text-muted-foreground mb-4">Sécurisez votre terrain viabilisé avec Titre Foncier.</p>
                  <div className="inline-block bg-card border border-border rounded-xl p-4 text-left shadow-sm">
                    <div className="flex items-center gap-2 text-sm font-bold mb-2"><Clock size={16} className="text-[#C8A96E]"/> Durée : Immédiat</div>
                    <div className="flex items-center gap-2 text-sm font-bold mb-2"><CreditCard size={16} className="text-[#C8A96E]"/> Budget : À partir de 6.5M FCFA</div>
                    <ul className="text-sm text-muted-foreground space-y-1 mt-3">
                      <li>• Titre Foncier individuel</li>
                      <li>• Viabilisation complète</li>
                      <li>• Financement CBAO possible</li>
                    </ul>
                  </div>
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-[#8B1A1A] text-white flex items-center justify-center font-bold text-xl border-4 border-background z-10">
                  1
                </div>
                <div className="md:w-5/12 pl-0 md:pl-8">
                  {pageImages['step1_image'] && (
                    <img src={pageImages['step1_image']} alt="Terrain viabilisé" className="rounded-2xl shadow-md" />
                  )}
                </div>
              </motion.div>

              {/* Step 2 */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="relative flex flex-col md:flex-row-reverse items-center justify-between"
              >
                <div className="md:w-5/12 mb-8 md:mb-0 pl-0 md:pl-8">
                  <h3 className="text-2xl font-bold text-[#8B1A1A] mb-2">Étape 2 : Construction</h3>
                  <p className="text-muted-foreground mb-4">Confiez-nous la construction quand vous êtes prêt.</p>
                  <div className="inline-block bg-card border border-border rounded-xl p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-sm font-bold mb-2"><Clock size={16} className="text-[#C8A96E]"/> Durée : 24-30 mois</div>
                    <div className="flex items-center gap-2 text-sm font-bold mb-2"><CreditCard size={16} className="text-[#C8A96E]"/> Budget : Selon modèle choisi</div>
                    <ul className="text-sm text-muted-foreground space-y-1 mt-3">
                      <li>• Plans architecturaux inclus</li>
                      <li>• Suivi de chantier rigoureux</li>
                      <li>• Garantie décennale</li>
                    </ul>
                  </div>
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-[#C8A96E] text-white flex items-center justify-center font-bold text-xl border-4 border-background z-10">
                  2
                </div>
                <div className="md:w-5/12 pr-0 md:pr-8">
                  {pageImages['step2_image'] && (
                    <img src={pageImages['step2_image']} alt="Construction villa" className="rounded-2xl shadow-md" />
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ADVANTAGES */}
        <section className="py-20 bg-background">
          <div className="container-custom">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-card p-8 rounded-2xl border border-border shadow-sm">
                <div className="w-14 h-14 bg-[#8B1A1A]/10 text-[#8B1A1A] rounded-xl flex items-center justify-center mb-6">
                  <CreditCard size={28} />
                </div>
                <h3 className="text-xl font-bold mb-3">Flexibilité budgétaire</h3>
                <p className="text-muted-foreground">Ne vous surendettez pas. Payez le terrain d'abord, reconstituez votre épargne, puis lancez la construction.</p>
              </div>
              <div className="bg-card p-8 rounded-2xl border border-border shadow-sm">
                <div className="w-14 h-14 bg-[#8B1A1A]/10 text-[#8B1A1A] rounded-xl flex items-center justify-center mb-6">
                  <ShieldCheck size={28} />
                </div>
                <h3 className="text-xl font-bold mb-3">Sécurité foncière</h3>
                <p className="text-muted-foreground">Le terrain vous appartient avec un Titre Foncier en votre nom avant même le début des travaux.</p>
              </div>
              <div className="bg-card p-8 rounded-2xl border border-border shadow-sm">
                <div className="w-14 h-14 bg-[#8B1A1A]/10 text-[#8B1A1A] rounded-xl flex items-center justify-center mb-6">
                  <Home size={28} />
                </div>
                <h3 className="text-xl font-bold mb-3">Accompagnement CPI</h3>
                <p className="text-muted-foreground">Un seul interlocuteur de l'achat du terrain jusqu'à la remise des clés de votre villa.</p>
              </div>
            </div>
          </div>
        </section>

        {/* SIMULATOR */}
        <section className="py-20 bg-[#8B1A1A] text-white">
          <div className="container-custom">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl md:text-4xl font-display font-bold mb-6 text-white">Simulateur de projet global</h2>
                <p className="text-white/80 mb-8 text-lg">
                  Estimez le coût total de votre projet hybride (Parcelle + Construction) et ajustez votre apport pour voir l'impact sur vos mensualités.
                </p>
                
                <div className="space-y-8 bg-white/10 p-8 rounded-2xl backdrop-blur-sm border border-white/20">
                  <div>
                    <label className="font-bold text-white block mb-3">Surface de la parcelle</label>
                    <div className="flex gap-4">
                      <label className={`flex-1 p-3 rounded-lg border cursor-pointer text-center transition-colors ${simParcelle === 200 ? 'bg-[#C8A96E] border-[#C8A96E] text-[#280500] font-bold' : 'border-white/30 hover:bg-white/5'}`}>
                        <input type="radio" name="parcelle" value={200} checked={simParcelle === 200} onChange={() => setSimParcelle(200)} className="hidden" />
                        200 m²
                      </label>
                      <label className={`flex-1 p-3 rounded-lg border cursor-pointer text-center transition-colors ${simParcelle === 225 ? 'bg-[#C8A96E] border-[#C8A96E] text-[#280500] font-bold' : 'border-white/30 hover:bg-white/5'}`}>
                        <input type="radio" name="parcelle" value={225} checked={simParcelle === 225} onChange={() => setSimParcelle(225)} className="hidden" />
                        225 m²
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-white block mb-3">Modèle de Villa</label>
                    <Select value={simVilla} onValueChange={setSimVilla}>
                      <SelectTrigger className="w-full bg-white/10 border-white/30 text-white h-12">
                        <SelectValue placeholder="Sélectionnez un modèle" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(VILLAS).map(([key, villa]) => (
                          <SelectItem key={key} value={key}>{villa.label} - {formatCurrency(villa.prix)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="font-bold text-white">Durée du crédit</label>
                      <span className="text-[#C8A96E] font-bold">{simDuree} ans</span>
                    </div>
                    <Slider 
                      value={[simDuree]} 
                      onValueChange={(v) => setSimDuree(v[0])} 
                      max={25} min={5} step={1}
                      className="py-4"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between mb-2">
                      <label className="font-bold text-white">Apport personnel (%)</label>
                      <span className="text-[#C8A96E] font-bold">{simApport}%</span>
                    </div>
                    <Slider 
                      value={[simApport]} 
                      onValueChange={(v) => setSimApport(v[0])} 
                      max={50} min={0} step={5}
                      className="py-4"
                    />
                  </div>
                </div>
              </div>
              
              <div className="bg-white text-foreground p-8 rounded-3xl shadow-2xl">
                <h3 className="text-2xl font-bold mb-6 text-center border-b border-border pb-4">Estimation du projet</h3>
                
                <div className="space-y-4 mb-8">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Coût Parcelle</span>
                    <span className="font-bold">{formatCurrency(parcellePrice)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Coût Construction</span>
                    <span className="font-bold">{formatCurrency(constructionPrice)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-4 border-t border-border">
                    <span className="font-bold text-lg">Coût Total</span>
                    <span className="font-bold text-xl text-[#8B1A1A]">{formatCurrency(totalCost)}</span>
                  </div>
                </div>

                <div className="bg-muted/30 p-6 rounded-xl border border-border mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Apport initial</span>
                    <span className="font-bold text-[#C8A96E]">{formatCurrency(apportAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Montant à financer</span>
                    <span className="font-bold">{formatCurrency(loanAmount)}</span>
                  </div>
                </div>

                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-1">Mensualité estimée (sur {simDuree} ans)</p>
                  <p className="text-4xl font-display font-bold text-[#8B1A1A] mb-2">{formatCurrency(monthlyPayment)}</p>
                  <p className="text-xs text-orange-600 font-medium mb-6 bg-orange-50 p-2 rounded-lg border border-orange-200">
                    ⚠️ Durée max CBAO pour terrain nu : 25 ans. Pour acquisition + construction CPI : jusqu'à 25 ans.
                  </p>
                  <Link to="/reserve-parcelle" className="bg-[#8B1A1A] hover:bg-[#6A1212] text-white font-bold rounded-lg w-full py-4 text-lg block transition-colors">
                    Démarrer mon projet
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-20 bg-background">
          <div className="container-custom max-w-3xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-display font-bold text-foreground mb-4">Questions Fréquentes</h2>
            </div>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="item-1">
                <AccordionTrigger className="text-left font-bold">Suis-je obligé de construire avec CPI si j'achète la parcelle ?</AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  Non, l'achat de la parcelle est indépendant. Cependant, choisir CPI pour la construction vous garantit le respect du cahier des charges de la cité et vous fait bénéficier de tarifs préférentiels.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="item-2">
                <AccordionTrigger className="text-left font-bold">Combien de temps puis-je attendre avant de construire ?</AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  Vous êtes propriétaire de votre terrain. Vous pouvez attendre le temps nécessaire pour reconstituer votre épargne ou obtenir un nouveau financement.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="item-3">
                <AccordionTrigger className="text-left font-bold">Le crédit CBAO couvre-t-il les deux étapes ?</AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  Vous pouvez faire un premier crédit pour le terrain. Une fois remboursé (ou si votre capacité d'endettement le permet), vous pouvez solliciter un second crédit pour la construction.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </section>

        {/* CONTACT */}
        <section className="py-16 bg-muted/30 text-center border-t border-border">
          <div className="container-custom">
            <h2 className="text-2xl font-display font-bold mb-8 text-foreground">Un conseiller dédié pour votre projet hybride</h2>
            <div className="flex flex-wrap justify-center gap-6 md:gap-12">
              <a href="tel:+221338202507" className="flex items-center gap-3 text-lg font-medium hover:text-[#8B1A1A] transition-colors">
                <div className="w-12 h-12 rounded-full bg-[#8B1A1A]/10 text-[#8B1A1A] flex items-center justify-center">
                  <Phone size={24} />
                </div>
                +221 33 820 25 07
              </a>
              <a href="https://wa.me/221776649400" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-lg font-medium hover:text-[#8B1A1A] transition-colors">
                <div className="w-12 h-12 rounded-full bg-[#8B1A1A]/10 text-[#8B1A1A] flex items-center justify-center">
                  <MessageCircle size={24} />
                </div>
                WhatsApp
              </a>
            </div>
          </div>
        </section>
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default ParcelleConstructionPage;
