import React from 'react';
import { MapPin } from 'lucide-react';

const LocationSection = () => {
  return (
    <section id="location" className="section-padding bg-white scroll-mt-20">
      <div className="container-custom">
        <div className="text-center mb-12">
          <h2 className="text-foreground">Où se trouve Ngolfagnick ?</h2>
        </div>

        <div className="relative rounded-3xl overflow-hidden card-shadow border border-border h-[300px] md:h-[500px]">
          <iframe 
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d123644.88321854215!2d-17.054443359375!3d14.583333015136719!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTTCsDM1JzAwLjAiTiAxNsKwNTcnMDAuMCJX!5e0!3m2!1sfr!2ssn!4v1630000000000!5m2!1sfr!2ssn" 
            width="100%" 
            height="100%" 
            style={{ border: 0 }} 
            allowFullScreen="" 
            loading="lazy" 
            title="Carte de localisation Ngolfagnick-Tassette"
            className="absolute inset-0"
          ></iframe>
          
          {/* Overlay Info Box */}
          <div className="absolute bottom-6 left-6 right-6 md:right-auto md:w-96 bg-white p-6 rounded-2xl shadow-xl border border-border z-10">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center shrink-0">
                <MapPin className="text-primary" size={24} />
              </div>
              <div>
                <h4 className="font-bold text-lg mb-1 text-foreground">Ngolfagnick – Tassette</h4>
                <p className="text-muted-foreground text-sm">
                  Commune de Sindia, Région de Thiès, Sénégal.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LocationSection;