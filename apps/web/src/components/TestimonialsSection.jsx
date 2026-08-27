
import React from 'react';
import { motion } from 'framer-motion';
import { Quote } from 'lucide-react';

const TestimonialsSection = () => {
  const testimonials = [
    {
      name: "Fatou Diallo",
      role: "Professeure de mathématiques — Académie de Dakar",
      initials: "FD",
      text: "Grâce au programme CHUES, j'ai pu acquérir une villa F3. Le suivi en ligne de mon dossier m'a permis d'être rassurée à chaque étape. C'est un rêve qui se réalise pour ma famille."
    },
    {
      name: "Moussa Sarr",
      role: "Instituteur — Académie de Thiès",
      initials: "MS",
      text: "Le processus est d'une transparence totale. L'accompagnement pour le financement avec la banque partenaire a été grandement facilité par l'équipe CPI. Je recommande vivement."
    },
    {
      name: "Aminata Ndiaye",
      role: "Enseignante du secondaire — Académie de Saint-Louis",
      initials: "AN",
      text: "La plateforme en ligne est très intuitive. J'ai pu soumettre tous mes documents sans me déplacer. J'en ai déjà parlé à plusieurs de mes collègues qui se sont inscrits."
    }
  ];

  return (
    <section className="py-24 bg-primary">
      <div className="container-custom">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
            Ce que disent les enseignants
          </h2>
          <p className="text-white/80 text-lg max-w-2xl mx-auto">
            Plus de 10 000 clients nous font confiance depuis 2003.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="bg-white/10 border border-accent/30 rounded-xl p-6 relative flex flex-col"
            >
              <Quote className="absolute top-6 left-6 w-10 h-10 text-accent opacity-30" />
              <p className="text-white/90 leading-relaxed mb-8 relative z-10 pt-8 flex-grow">
                "{testimonial.text}"
              </p>
              <div className="flex items-center gap-4 mt-auto">
                <div className="w-12 h-12 rounded-full bg-accent text-white flex items-center justify-center font-bold shrink-0">
                  {testimonial.initials}
                </div>
                <div>
                  <h4 className="text-white font-bold">{testimonial.name}</h4>
                  <p className="text-accent text-sm">{testimonial.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="text-center">
          <p className="text-white/50 text-[11px] italic">
            Les témoignages reflètent des expériences individuelles. Les résultats peuvent varier selon les dossiers.
          </p>
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
