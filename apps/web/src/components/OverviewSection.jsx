import React from 'react';
import { CheckCircle2 } from 'lucide-react';

const OverviewSection = () => {
  return (
    <section id="overview" className="section-padding bg-background scroll-mt-20">
      <div className="container-custom">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-start">
          
          {/* Left Column - 60% */}
          <div className="lg:col-span-7">
            <h2 className="mb-6 text-foreground">Un cadre de vie exceptionnel</h2>
            <div className="prose prose-lg text-muted-foreground mb-10">
              <p>
                Située dans la commune de Sindia, la Cité Résidentielle de Ngolfagnick-Tassette offre un environnement paisible et sécurisé, idéal pour les familles. Ce programme exclusif s'étend sur plus de 40 hectares de terres saines (sol Dior), garantissant une construction solide et pérenne, à l'abri des inondations.
              </p>
              <p>
                Pensé pour le bien-être de la communauté enseignante, le site bénéficie d'un emplacement stratégique au carrefour des grands axes de développement du Sénégal, alliant la tranquillité de la nature à la proximité des infrastructures urbaines majeures.
              </p>
            </div>

            <h3 className="text-xl mb-6 text-foreground">Distances et accès</h3>
            <ul className="space-y-4">
              {[
                { icon: "🚗", text: "45 min de Dakar" },
                { icon: "🚗", text: "15 min de Diamniadio" },
                { icon: "✈️", text: "15 min de l'Aéroport Blaise Diagne" },
                { icon: "🚗", text: "20 min de Mbour" },
                { icon: "🛣️", text: "10 min de l'autoroute ILA Touba" }
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-4 text-lg text-foreground font-medium bg-white p-4 rounded-xl border border-border shadow-sm">
                  <span className="text-2xl">{item.icon}</span>
                  {item.text}
                </li>
              ))}
            </ul>
          </div>

          {/* Right Column - 40% */}
          <div className="lg:col-span-5">
            <div className="bg-primary rounded-2xl p-8 md:p-10 text-primary-foreground shadow-xl sticky top-32">
              <h3 className="text-white mb-8 text-2xl">Caractéristiques du site</h3>
              <ul className="space-y-6">
                {[
                  "Surface parcelles : 225 m²",
                  "Sol : Dior (non inondable)",
                  "Livré viabilisé (eau, électricité, voirie)",
                  "Zone accessible toute l'année",
                  "Titre foncier en cours de délibération",
                  "Proximité immédiate mairie de Sindia"
                ].map((feature, i) => (
                  <li key={i} className="flex items-start gap-4">
                    <CheckCircle2 className="text-accent shrink-0 mt-1" size={24} />
                    <span className="text-lg text-white/90 leading-snug">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default OverviewSection;