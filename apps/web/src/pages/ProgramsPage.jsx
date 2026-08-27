import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { programUrl } from '@/lib/utils.js';
import { MapPin, Home, ArrowRight } from 'lucide-react';
import Header from '@/components/Header.jsx';
import Footer from '@/components/Footer.jsx';
import WhatsAppButton from '@/components/WhatsAppButton.jsx';
import pb from '@/lib/pocketbaseClient';

const ProgramsPage = () => {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageContent, setPageContent] = useState({});

  useEffect(() => {
    pb.collection('pages_content')
      .getFullList({ filter: 'page_name = "programmes_catalog"', sort: 'order', $autoCancel: false })
      .then(records => {
        const map = {};
        records.forEach(r => { map[r.section_name] = r; });
        setPageContent(map);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const records = await pb.collection('programs').getList(1, 6, {
          sort: '-created',
          $autoCancel: false
        });
        setPrograms(records.items);
      } catch (error) {
        console.error("Error fetching programs:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPrograms();
  }, []);

  const pc = (key, fallback = '') => pageContent[key]?.title || fallback;
  const pcd = (key, fallback = '') => pageContent[key]?.description || fallback;

  return (
    <div className="min-h-screen flex flex-col">
      <Helmet>
        <title>Nos Programmes | CPI Immobilier</title>
      </Helmet>

      <Header />

      <main id="main-content" tabIndex={-1} className="flex-grow bg-muted/30">
        <div className="bg-primary text-primary-foreground py-16">
          <div className="container-custom">
            {pageContent['badge_garantie']?.is_active && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#D38918]/20 text-[#1400FF] text-sm font-bold mb-4">
                {pc('badge_garantie', 'Titre foncier garanti')}
              </div>
            )}
            <h1 className="mb-4">{pc('hero', 'Nos Programmes Immobiliers')}</h1>
            <p className="text-primary-foreground/80 text-lg max-w-2xl">
              {pcd('hero', "Découvrez notre sélection de biens adaptés aux enseignants, répartis sur l'ensemble du territoire national.")}
            </p>
          </div>
        </div>

        <div className="container-custom py-12">
          {loading ? (
            <div className="text-center py-20">Chargement des programmes...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {programs.map((program) => (
                <div key={program.id} className="bg-card rounded-2xl overflow-hidden card-shadow flex flex-col transition-transform hover:-translate-y-1 duration-300">
                  <div className="aspect-[4/3] bg-muted relative">
                    {program.image_couverture ? (
                      <img
                        src={pb.files.getUrl(program, program.image_couverture)}
                        alt={program.titre}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <Home size={48} className="opacity-20" />
                      </div>
                    )}
                    <div className="absolute top-4 left-4 bg-background/90 backdrop-blur px-3 py-1 rounded-full text-sm font-medium">
                      {program.type}
                    </div>
                  </div>
                  <div className="p-6 flex flex-col flex-grow">
                    <div className="flex items-center gap-2 text-muted-foreground text-sm mb-3">
                      <MapPin size={16} />
                      <span>{program.localisation || program.region || 'Sénégal'}</span>
                    </div>
                    <h3 className="text-xl mb-2">{program.titre}</h3>
                    <p className="text-muted-foreground text-sm mb-6 line-clamp-2 flex-grow">
                      {program.description_courte || program.description || 'Aucune description disponible.'}
                    </p>
                    <div className="flex items-center justify-between mt-auto pt-4 border-t">
                      <div className="font-bold text-lg text-primary">
                        {program.prix_mensuel ? `${program.prix_mensuel.toLocaleString('fr-FR')} XOF/mois` : 'Sur demande'}
                      </div>
                      <Link to={programUrl(program)} className="text-sm font-medium text-primary hover:underline flex items-center gap-1">
                        Détails <ArrowRight size={16} />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <WhatsAppButton />
      <Footer />
    </div>
  );
};

export default ProgramsPage;
