import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Home, Map, ArrowRight } from 'lucide-react';

const PropertyTypesSection = () => {
  return (
    <section id="property-types" className="section-padding bg-secondary scroll-mt-20">
      <div className="container-custom">
        <div className="text-center mb-12">
          <h2 className="text-secondary-foreground mb-4">Choisissez votre bien</h2>
          <p className="text-secondary-foreground/80 text-lg max-w-2xl mx-auto">
            Des options adaptées à votre projet et à votre budget, avec des facilités de paiement exclusives.
          </p>
        </div>

        <Tabs defaultValue="parcelles" className="max-w-5xl mx-auto">
          <TabsList className="grid w-full grid-cols-2 mb-12 h-16 bg-white/50 p-1 rounded-2xl">
            <TabsTrigger value="parcelles" className="text-lg font-bold rounded-xl data-[state=active]:bg-primary data-[state=active]:text-white">
              <Map className="mr-2" size={20} />
              Parcelles Viabilisées
            </TabsTrigger>
            <TabsTrigger value="villas" className="text-lg font-bold rounded-xl data-[state=active]:bg-primary data-[state=active]:text-white">
              <Home className="mr-2" size={20} />
              Villas Clés en Main
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: PARCELLES */}
          <TabsContent value="parcelles" className="animate-in fade-in-50 duration-500">
            <div className="bg-white rounded-3xl p-8 md:p-12 card-shadow">
              <h3 className="text-2xl mb-4 text-foreground">Terrains prêts à construire</h3>
              <p className="text-muted-foreground mb-8 text-lg">
                Nos parcelles sont livrées entièrement viabilisées (eau, électricité, voirie) avec la garantie d'un titre foncier. Construisez la maison de vos rêves à votre rythme.
              </p>

              <div className="overflow-x-auto mb-10">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-border">
                      <th className="py-4 px-6 font-bold text-foreground">Type</th>
                      <th className="py-4 px-6 font-bold text-foreground">Surface</th>
                      <th className="py-4 px-6 font-bold text-foreground">Prix total</th>
                      <th className="py-4 px-6 font-bold text-foreground">Apport (20%)</th>
                      <th className="py-4 px-6 font-bold text-primary">Mensualité*</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-border hover:bg-muted/30 transition-colors">
                      <td className="py-5 px-6 font-bold">Parcelle S</td>
                      <td className="py-5 px-6 text-muted-foreground">200 m²</td>
                      <td className="py-5 px-6 font-medium">3 500 000 XOF</td>
                      <td className="py-5 px-6 text-muted-foreground">700 000 XOF</td>
                      <td className="py-5 px-6 font-bold text-primary">~ 45 000 XOF</td>
                    </tr>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-5 px-6 font-bold">Parcelle M</td>
                      <td className="py-5 px-6 text-muted-foreground">225 m²</td>
                      <td className="py-5 px-6 font-medium">4 000 000 XOF</td>
                      <td className="py-5 px-6 text-muted-foreground">800 000 XOF</td>
                      <td className="py-5 px-6 font-bold text-primary">~ 52 000 XOF</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              
              <p className="text-sm text-muted-foreground italic mb-8">* Estimation sur 7 ans via financement bancaire partenaire, soumise à conditions.</p>
              
              <div className="text-center">
                <a href="#registration" className="btn-primary text-lg px-10">
                  Réserver une parcelle
                </a>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: VILLAS */}
          <TabsContent value="villas" className="animate-in fade-in-50 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Villa F3 */}
              <div className="bg-white rounded-3xl overflow-hidden card-shadow flex flex-col">
                <div className="h-64 bg-muted relative">
                  {/* image chargée via prop ou CMS */}
                  <div className="absolute top-4 left-4 bg-white px-4 py-1 rounded-full font-bold text-primary shadow-md">
                    Villa F3
                  </div>
                </div>
                <div className="p-8 flex flex-col flex-grow">
                  <ul className="space-y-3 mb-8 flex-grow">
                    <li className="flex justify-between border-b border-border pb-2">
                      <span className="text-muted-foreground">Surface bâtie</span>
                      <span className="font-bold">85 m²</span>
                    </li>
                    <li className="flex justify-between border-b border-border pb-2">
                      <span className="text-muted-foreground">Chambres</span>
                      <span className="font-bold">2</span>
                    </li>
                    <li className="flex justify-between border-b border-border pb-2">
                      <span className="text-muted-foreground">Salon</span>
                      <span className="font-bold">1 grand salon</span>
                    </li>
                    <li className="flex justify-between border-b border-border pb-2">
                      <span className="text-muted-foreground">Salles de bain</span>
                      <span className="font-bold">2</span>
                    </li>
                  </ul>
                  
                  <div className="mb-6">
                    <div className="text-sm text-muted-foreground uppercase tracking-wider font-bold mb-1">À partir de</div>
                    <div className="text-3xl font-bold text-primary">18 500 000 XOF</div>
                    <div className="text-sm text-muted-foreground mt-1">Mensualité estimée : ~ 145 000 XOF/mois</div>
                  </div>
                  
                  <a href="#registration" className="btn-outline w-full mt-auto">
                    M'informer sur la F3
                  </a>
                </div>
              </div>

              {/* Villa F4 */}
              <div className="bg-white rounded-3xl overflow-hidden card-shadow flex flex-col relative">
                <div className="absolute top-4 right-4 z-10 bg-accent text-white px-3 py-1 rounded-full text-xs font-bold shadow-md">
                  Recommandé
                </div>
                <div className="h-64 bg-muted relative">
                  {/* image chargée via prop ou CMS */}
                  <div className="absolute top-4 left-4 bg-white px-4 py-1 rounded-full font-bold text-primary shadow-md">
                    Villa F4
                  </div>
                </div>
                <div className="p-8 flex flex-col flex-grow">
                  <ul className="space-y-3 mb-8 flex-grow">
                    <li className="flex justify-between border-b border-border pb-2">
                      <span className="text-muted-foreground">Surface bâtie</span>
                      <span className="font-bold">110 m²</span>
                    </li>
                    <li className="flex justify-between border-b border-border pb-2">
                      <span className="text-muted-foreground">Chambres</span>
                      <span className="font-bold">3</span>
                    </li>
                    <li className="flex justify-between border-b border-border pb-2">
                      <span className="text-muted-foreground">Salon</span>
                      <span className="font-bold">1 grand salon</span>
                    </li>
                    <li className="flex justify-between border-b border-border pb-2">
                      <span className="text-muted-foreground">Salles de bain</span>
                      <span className="font-bold">3</span>
                    </li>
                  </ul>
                  
                  <div className="mb-6">
                    <div className="text-sm text-muted-foreground uppercase tracking-wider font-bold mb-1">À partir de</div>
                    <div className="text-3xl font-bold text-primary">24 000 000 XOF</div>
                    <div className="text-sm text-muted-foreground mt-1">Mensualité estimée : ~ 185 000 XOF/mois</div>
                  </div>
                  
                  <a href="#registration" className="btn-primary w-full mt-auto">
                    M'informer sur la F4
                  </a>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
};

export default PropertyTypesSection;