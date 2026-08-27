import React, { useState, useRef, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { toast } from 'sonner';
import {
  MapPin, Phone, Mail, Send, CheckCircle, Facebook,
  Instagram, Linkedin, Youtube, ArrowRight, MessageCircle
} from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import apiServerClient from '@/lib/apiServerClient.js';
import { trackEvent } from '@/lib/analytics.js';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import { fadeUp, stagger, BURGUNDY, GOLD, DARK, CREAM, HERO_OVERLAY } from '@/lib/motion.js';

/* ── Reveal ────────────────────────────────────────────────────────────── */
const Reveal = ({ children, className = '', delay = 0 }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.div ref={ref} custom={delay} variants={fadeUp}
      initial="hidden" animate={inView ? 'visible' : 'hidden'} className={className}>
      {children}
    </motion.div>
  );
};

const INPUT_CLS = `w-full bg-white/[0.06] border border-white/10 rounded-xl px-4 py-3.5 text-white
  placeholder:text-white/60 text-sm focus:outline-none focus:border-[#D38918] focus:ring-1
  focus:ring-[#D38918] transition-all`;

/* ════════════════════════════════════════════════════════════════════════ */
export default function ContactPage() {
  const [form, setForm] = useState({ nom: '', email: '', telephone: '', sujet: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [contactInfo, setContactInfo] = useState({});

  useEffect(() => {
    pb.collection('pages_content').getFullList({ filter: 'page_name = "contact"', $autoCancel: false })
      .then(rows => setContactInfo(rows.reduce((a, r) => { a[r.section_name] = r; return a; }, {})))
      .catch(() => {});
  }, []);

  const adresse = contactInfo['contact_adresse']?.description?.split('\n').filter(Boolean) || ['Ngor, Lot N°8 à côté de la station Shell', 'Dakar, Sénégal'];
  const phones  = contactInfo['contact_phones']?.description?.split('\n').filter(Boolean) || ['+221 33 820 25 07', '+221 77 664 94 00'];
  const email   = contactInfo['contact_email']?.title || 'cpi@cpi-immobilier.com';
  const fbLink  = contactInfo['social_facebook']?.description || 'https://facebook.com/cpiimmobilier';
  const igLink  = contactInfo['social_instagram']?.description || 'https://instagram.com/cpiimmobilier';
  const liLink  = contactInfo['social_linkedin']?.description || 'https://linkedin.com/company/cpi-immobilier';

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.nom || !form.email || !form.message) {
      toast.error('Veuillez remplir tous les champs obligatoires.'); return;
    }
    setLoading(true);
    try {
      // Ne pas envoyer sujet vide (le select field PocketBase le rejette si chaîne vide)
      const payload = { ...form, status: 'new' };
      if (!payload.sujet) delete payload.sujet;
      await pb.collection('contact_messages').create(payload, { $autoCancel: false });

      // Entrée dans le CRM Leads (capture unifiée) — fire-and-forget
      const nameParts = (form.nom || '').trim().split(/\s+/);
      pb.collection('leads').create({
        firstName: nameParts[0] || form.nom || '',
        lastName:  nameParts.slice(1).join(' ') || '',
        email:     form.email,
        phone:     form.telephone || '',
        source:    'Contact',
        status:    'Nouveau',
        priorite:  'Tiède',
        interest:  'Non défini',
        notes:     form.sujet ? `Sujet : ${form.sujet}\n${form.message}` : form.message,
      }, { $autoCancel: false }).catch(() => {});

      // Notifications internes + email vers contact@cpi-chues.com (fire-and-forget)
      pb.collection('notifications').create({
        userId: 'broadcast',
        title: `📩 Nouveau message de ${form.nom}`,
        message: `Sujet : "${form.sujet || 'Sans sujet'}" — ${form.email}`,
        type: 'info', isRead: false, link: '/admin/leads',
      }, { $autoCancel: false }).catch(() => {});

      apiServerClient.fetch('/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: 'contact@cpi-chues.com',
          subject: `📩 Nouveau message de contact — ${form.nom}${form.sujet ? ' : ' + form.sujet : ''}`,
          templateName: 'contact_message',
          data: {
            nom:       form.nom,
            email:     form.email,
            telephone: form.telephone || 'Non renseigné',
            sujet:     form.sujet     || 'Non renseigné',
            message:   form.message,
          },
        }),
      }).catch(err => console.warn('[Contact] email notification failed:', err));
      toast.success('Votre message a bien été envoyé !');
      trackEvent('Message de contact envoyé', { sujet: form.sujet || 'non précisé' });
      setForm({ nom: '', email: '', telephone: '', sujet: '', message: '' });
      setDone(true);
      setTimeout(() => setDone(false), 5000);
    } catch (err) {
      console.error('[Contact] erreur envoi:', err?.response || err);
      toast.error("Une erreur est survenue. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Contact CPI Immobilier — Dakar Sénégal</title>
        <meta name="description" content="Contactez CPI Immobilier : +221 77 664 94 00 ou WhatsApp. Bureau route de Ngor, Dakar. Questions villas, parcelles et financement CBAO enseignants." />
        <link rel="canonical" href="https://cpi-chues.com/contact" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="keywords" content="contact CPI Immobilier, téléphone CPI Sénégal, WhatsApp CPI immobilier, bureau CPI Dakar, adresse CPI Ngor Dakar, renseignement programme CHUES, réservation villa enseignant, contacter promoteur enseignant Sénégal, CPI Immobilier +221, question financement CBAO, prise contact programme immobilier Thiès, CPI enseignant Dakar contact, informations logement fonctionnaire Sénégal" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CPI Immobilier Sénégal" />
        <meta property="og:locale" content="fr_SN" />
        <meta property="og:title" content="Contact — CPI Immobilier CHUES Sénégal" />
        <meta property="og:description" content="Contactez CPI Immobilier au +221 77 664 94 00 ou par WhatsApp pour toute question sur les villas, parcelles, financement CBAO et réservation. Bureau à Dakar, programme à Thiès." />
        <meta property="og:url" content="https://cpi-chues.com/contact" />
        <meta property="og:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Contacter CPI Immobilier — Programme enseignants Sénégal" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Contact — CPI Immobilier CHUES" />
        <meta name="twitter:description" content="Contactez CPI Immobilier pour toute question sur nos programmes, le financement ou la réservation." />
        <meta name="twitter:image" content="https://res.cloudinary.com/dhh5g4a2h/image/upload/f_auto,q_auto/v1776947849/Maison_moderne_et_famille_souriante_y8szh0.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          '@id': 'https://cpi-chues.com/#organization',
          name: 'CPI — Compagnie Prestige Immobilier',
          alternateName: 'CPI CHUES',
          url: 'https://cpi-chues.com',
          logo: 'https://cpi-chues.com/logos/cpi-logo.png',
          image: 'https://cpi-chues.com/logos/cpi-logo.png',
          description: 'Programme immobilier dédié aux enseignants du Sénégal : villas et parcelles à Thiès. Financement CBAO, titre foncier.',
          priceRange: '8 500 000 FCFA – 48 200 000 FCFA',
          currenciesAccepted: 'XOF',
          paymentAccepted: 'Crédit bancaire, virement bancaire',
          telephone: '+221776649400',
          email: 'cpi@cpi-immobilier.com',
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Route de Ngor, Lot N°8',
            addressLocality: 'Dakar',
            addressRegion: 'Dakar',
            addressCountry: 'SN',
          },
          geo: { '@type': 'GeoCoordinates', latitude: 14.79, longitude: -16.93 },
          openingHoursSpecification: [
            { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday'], opens: '08:00', closes: '18:00' },
            { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday'], opens: '09:00', closes: '13:00' },
          ],
          sameAs: [
            'https://cpi.sn',
            'https://fr-fr.facebook.com/immobilierCPI/',
            'https://sn.linkedin.com/company/compagnieprestigeimmobilier',
          ],
          areaServed: [
            { '@type': 'Country', name: 'Sénégal' },
            ...['Dakar','Thiès','Diourbel','Saint-Louis','Kaolack','Ziguinchor','Louga','Fatick','Kolda','Tambacounda','Matam','Kaffrine','Sédhiou','Kédougou']
              .map(nom => ({ '@type': 'State', name: nom, containedInPlace: { '@type': 'Country', name: 'Sénégal' } })),
          ],
          contactPoint: {
            '@type': 'ContactPoint',
            telephone: '+221776649400',
            contactType: 'customer service',
            areaServed: 'SN',
            availableLanguage: ['French', 'Wolof'],
          },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://cpi-chues.com/' },
            { '@type': 'ListItem', position: 2, name: 'Contact' },
          ],
        })}</script>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} style={{ background: DARK, minHeight: '100vh' }}>

        {/* ── Hero strip ────────────────────────────────────────────────── */}
        <section className="relative min-h-[80vh] flex items-center px-5 sm:px-8 overflow-hidden" style={{ background: DARK }}>
          {contactInfo['hero_background']?.image_url && (
            <div className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${contactInfo['hero_background'].image_url})` }} />
          )}
          {contactInfo['hero_background']?.image_url && (
            <div className="absolute inset-0" style={{ background: HERO_OVERLAY }} />
          )}
          <div className="absolute inset-0 opacity-[0.04]"
            style={{ backgroundImage: `linear-gradient(${GOLD} 1px,transparent 1px),linear-gradient(90deg,${GOLD} 1px,transparent 1px)`, backgroundSize: '60px 60px' }} />
          <div className="absolute inset-0 opacity-20"
            style={{ background: `radial-gradient(ellipse at 30% 50%, ${BURGUNDY} 0%, transparent 60%)` }} />

          <div className="relative max-w-6xl mx-auto w-full py-20">
            <motion.div variants={stagger} initial="hidden" animate="visible">
              <motion.span variants={fadeUp}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-6"
                style={{ background: `${BURGUNDY}33`, border: `1px solid ${GOLD}44`, color: GOLD }}>
                <MessageCircle size={14} /> Contactez-nous
              </motion.span>
              <motion.h1 variants={fadeUp}
                className="text-4xl sm:text-5xl font-bold text-white mb-4">
                Parlons de votre<br /><span style={{ color: GOLD }}>projet immobilier</span>
              </motion.h1>
              <motion.p variants={fadeUp} className="text-white/60 text-lg max-w-xl">
                Notre équipe est disponible pour répondre à toutes vos questions et vous accompagner dans votre démarche.
              </motion.p>
            </motion.div>
          </div>
        </section>

        {/* ── Main grid ─────────────────────────────────────────────────── */}
        <section className="px-5 sm:px-8 pb-20" style={{ background: DARK }}>
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

              {/* ── Left info panel ──────────────────────── */}
              <div className="lg:col-span-2 space-y-6">

                {/* Contact info card */}
                <Reveal>
                  <div className="p-7 rounded-2xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <h2 className="font-bold text-white mb-6 text-lg">Nos coordonnées</h2>
                    <div className="space-y-5">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ background: `${BURGUNDY}40` }}>
                          <MapPin size={18} style={{ color: GOLD }} />
                        </div>
                        <div>
                          <p className="text-white/70 text-xs font-medium uppercase tracking-wider mb-1">Adresse</p>
                          {adresse.map((l, i) => <p key={i} className="text-white/80 text-sm">{l}</p>)}
                        </div>
                      </div>

                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ background: `${BURGUNDY}40` }}>
                          <Phone size={18} style={{ color: GOLD }} />
                        </div>
                        <div>
                          <p className="text-white/70 text-xs font-medium uppercase tracking-wider mb-1">Téléphone</p>
                          {phones.map((p, i) => {
                            const clean = p.replace(/\s/g, '').replace(/^\+/, '');
                            const isWa  = p.includes('77');
                            return (
                              <a key={i} href={isWa ? `https://wa.me/${clean}` : `tel:+${clean}`}
                                target={isWa ? '_blank' : undefined} rel="noopener noreferrer"
                                className="block text-sm hover:text-white transition-colors" style={{ color: 'rgba(255,255,255,0.8)' }}>
                                {p}{isWa ? ' (WhatsApp)' : ''}
                              </a>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ background: `${BURGUNDY}40` }}>
                          <Mail size={18} style={{ color: GOLD }} />
                        </div>
                        <div>
                          <p className="text-white/70 text-xs font-medium uppercase tracking-wider mb-1">Email</p>
                          <a href={`mailto:${email}`} className="text-sm hover:text-white transition-colors break-all"
                            style={{ color: 'rgba(255,255,255,0.8)' }}>{email}</a>
                        </div>
                      </div>
                    </div>

                    {/* Socials */}
                    <div className="mt-6 pt-6" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                      <p className="text-white/70 text-xs font-medium uppercase tracking-wider mb-3">Réseaux sociaux</p>
                      <div className="flex gap-2">
                        {[
                          { href: fbLink, Icon: Facebook, label: 'Facebook' },
                          { href: igLink, Icon: Instagram, label: 'Instagram' },
                          { href: liLink, Icon: Linkedin, label: 'LinkedIn' },
                        ].map(({ href, Icon, label }) => (
                          <motion.a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                            whileHover={{ scale: 1.1, backgroundColor: BURGUNDY }} whileTap={{ scale: 0.95 }}
                            className="w-9 h-9 rounded-full flex items-center justify-center transition-colors"
                            style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.6)' }}>
                            <Icon size={15} />
                          </motion.a>
                        ))}
                      </div>
                    </div>
                  </div>
                </Reveal>

                {/* Horaires */}
                <Reveal delay={0.1}>
                  <div className="p-6 rounded-2xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <h4 className="font-bold text-white mb-4 text-sm">Horaires d'ouverture</h4>
                    <div className="space-y-2 text-sm">
                      {[
                        { jours: 'Lundi — Vendredi', heures: '08h00 — 18h00' },
                        { jours: 'Samedi', heures: '09h00 — 13h00' },
                        { jours: 'Dimanche', heures: 'Fermé' },
                      ].map(({ jours, heures }) => (
                        <div key={jours} className="flex justify-between">
                          <span className="text-white/50">{jours}</span>
                          <span className="text-white/80 font-medium">{heures}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>

                {/* WhatsApp CTA */}
                <Reveal delay={0.15}>
                  <a href={`https://wa.me/${phones.find(p => p.includes('77'))?.replace(/\s/g, '').replace(/^\+/, '') || '221776649400'}`}
                    target="_blank" rel="noopener noreferrer">
                    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      className="flex items-center justify-center gap-3 p-4 rounded-2xl font-bold text-white cursor-pointer"
                      style={{ background: '#25D366', boxShadow: '0 4px 20px rgba(37,211,102,0.3)' }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                      </svg>
                      Écrire sur WhatsApp
                    </motion.div>
                  </a>
                </Reveal>
              </div>

              {/* ── Right form ───────────────────────────── */}
              <div className="lg:col-span-3">
                <Reveal>
                  <div className="p-8 rounded-2xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <h2 className="font-bold text-white text-xl mb-6">Envoyer un message</h2>

                    <AnimatePresence mode="wait">
                      {done ? (
                        <motion.div key="done"
                          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                          className="flex flex-col items-center justify-center py-16 text-center gap-4">
                          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-2"
                            style={{ background: 'rgba(52,211,153,0.15)' }}>
                            <CheckCircle size={32} className="text-emerald-400" />
                          </div>
                          <h4 className="text-white font-bold text-xl">Message envoyé !</h4>
                          <p className="text-white/50 text-sm">Notre équipe vous répondra dans les plus brefs délais.</p>
                        </motion.div>
                      ) : (
                        <motion.form key="form" onSubmit={submit} className="space-y-4"
                          initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label htmlFor="contact-nom" className="block text-white/50 text-xs font-medium mb-1.5 uppercase tracking-wider">Nom complet *</label>
                              <input id="contact-nom" value={form.nom} onChange={set('nom')} required placeholder="Votre nom" className={INPUT_CLS} />
                            </div>
                            <div>
                              <label htmlFor="contact-email" className="block text-white/50 text-xs font-medium mb-1.5 uppercase tracking-wider">Email *</label>
                              <input id="contact-email" type="email" value={form.email} onChange={set('email')} required placeholder="votre@email.com" className={INPUT_CLS} />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label htmlFor="contact-telephone" className="block text-white/50 text-xs font-medium mb-1.5 uppercase tracking-wider">Téléphone</label>
                              <input id="contact-telephone" value={form.telephone} onChange={set('telephone')} placeholder="+221 7X XXX XX XX" className={INPUT_CLS} />
                            </div>
                            <div>
                              <label htmlFor="contact-sujet" className="block text-white/50 text-xs font-medium mb-1.5 uppercase tracking-wider">Sujet</label>
                              <select id="contact-sujet" value={form.sujet} onChange={set('sujet')} className={INPUT_CLS} style={{ appearance: 'none' }}>
                                <option value="">Choisir un sujet</option>
                                <option value="villa">Villas</option>
                                <option value="parcelle">Parcelles</option>
                                <option value="financement">Financement bancaire</option>
                                <option value="programme">Programme enseignants</option>
                                <option value="construction">Construction / Suivi chantier</option>
                                <option value="autre">Autre</option>
                              </select>
                            </div>
                          </div>
                          <div>
                            <label htmlFor="contact-message" className="block text-white/50 text-xs font-medium mb-1.5 uppercase tracking-wider">Message *</label>
                            <textarea id="contact-message" value={form.message} onChange={set('message')} required rows={5}
                              placeholder="Décrivez votre projet ou posez votre question…" className={INPUT_CLS} />
                          </div>

                          <motion.button type="submit" disabled={loading}
                            whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }}
                            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold text-white transition-all disabled:opacity-60"
                            style={{ background: BURGUNDY }}>
                            {loading ? (
                              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                              </svg>
                            ) : <><Send size={16} /> Envoyer le message</>}
                          </motion.button>

                          <p className="text-white/25 text-xs text-center">* Champs obligatoires</p>
                        </motion.form>
                      )}
                    </AnimatePresence>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ── Map ───────────────────────────────────────────────────────── */}
        <section className="px-5 sm:px-8 pb-20" style={{ background: DARK }}>
          <div className="max-w-6xl mx-auto">
            <Reveal>
              <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
                <iframe
                  title="Localisation CPI Immobilier"
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3858.9!2d-17.4833!3d14.7542!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTTCsDQ1JzE1LjEiTiAxN8KwMjgnNTkuOSJX!5e0!3m2!1sfr!2ssn!4v1622000000000!5m2!1sfr!2ssn"
                  className="w-full h-64 grayscale"
                  allowFullScreen loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </Reveal>
          </div>
        </section>

      </main>

      <Footer />
    </>
  );
}
