import React, { useState, useEffect } from 'react';
import { MessageCircle } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';
import { trackEvent } from '@/lib/analytics.js';

const WhatsAppButton = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [waNumber, setWaNumber] = useState('221776649400');

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 1000);

    // Fetch dynamic WhatsApp number from pages_content
    pb.collection('pages_content').getFirstListItem(
      'page_name = "contact" && section_name = "contact_phones"',
      { $autoCancel: false }
    ).then(record => {
      if (record?.description) {
        // Extract last phone number (typically the WhatsApp one with "77")
        const lines = record.description.split('\n').filter(Boolean);
        const waLine = lines.find(l => l.includes('77')) || lines[lines.length - 1];
        if (waLine) {
          const clean = waLine.replace(/[\s+\-().]/g, '');
          if (clean.length >= 9) setWaNumber(clean);
        }
      }
    }).catch(() => {});

    return () => clearTimeout(timer);
  }, []);

  if (!isVisible) return null;

  return (
    <a
      href={`https://wa.me/${waNumber}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent('Clic WhatsApp', { source: 'bouton flottant' })}
      className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-110 hover:shadow-xl animate-in fade-in duration-500"
      aria-label="Contactez-nous sur WhatsApp"
      title="Contactez-nous sur WhatsApp"
    >
      <MessageCircle size={28} />
    </a>
  );
};

export default WhatsAppButton;
