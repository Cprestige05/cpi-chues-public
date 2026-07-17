
import React from 'react';
import { MessageCircle } from 'lucide-react';

const FloatingWhatsAppButton = () => {
  // Format constant : SANS le "+" et SANS espaces
  const whatsappNumber = "221776649400";
  const message = encodeURIComponent("Bonjour, j'ai besoin d'aide concernant mon dossier CPI Immobilier.");
  
  // Format URL : https://wa.me/221776649400
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${message}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-[#25D366] text-white px-4 py-3 rounded-full shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group"
      title="Contactez-nous sur WhatsApp"
    >
      <MessageCircle size={24} className="text-white" />
      <span className="font-bold hidden md:inline-block group-hover:inline-block overflow-hidden whitespace-nowrap">
        Aide
      </span>
    </a>
  );
};

export default FloatingWhatsAppButton;
