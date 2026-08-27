import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';

// ---------------------------------------------------------------------------
// FAQ data
// ---------------------------------------------------------------------------
const FAQ = [
  {
    keywords: ['dossier', 'statut', 'état', 'avancement'],
    answer:
      "Votre dossier est visible dans votre tableau de bord. Si votre statut est \"En traitement\", l'équipe CPI l'examine sous 48-72h ouvrables.",
  },
  {
    keywords: ['document', 'fichier', 'upload', 'pièce', 'cni', 'passeport'],
    answer:
      'Vous pouvez uploader vos documents dans la section "Mes Documents". Formats acceptés : PDF, JPG, PNG. La taille est illimitée.',
  },
  {
    keywords: ['financement', 'cbao', 'crédit', 'prêt', 'banque'],
    answer:
      'Le financement de nos banques partenaires est disponible pour les enseignants membres CHUES. La validation prend 5 à 10 jours ouvrables après envoi du dossier complet.',
  },
  {
    keywords: ['paiement', 'virement', 'montant', 'prix', 'tarif'],
    answer:
      'Les montants et échéances sont visibles dans "Mon financement" et "Échéancier". Pour toute question, contactez notre équipe.',
  },
  {
    keywords: ['programme', 'parcelle', 'villa', 'lot', 'bien'],
    answer:
      'Découvrez nos programmes disponibles sur la page Programmes. Chaque programme précise la localisation, superficie et prix.',
  },
  {
    keywords: ['parrainage', 'parrain', 'filleul', 'commission'],
    answer:
      'Parrainez un proche et obtenez une commission. Rendez-vous dans la section "Parrainer" de votre tableau de bord.',
  },
  {
    keywords: ['contact', 'téléphone', 'email', 'joindre', 'appel'],
    answer:
      'Contactez-nous par email à contact@cpi-immobilier.com ou via la section Messages de votre espace client.',
  },
  {
    keywords: ['chantier', 'construction', 'travaux', 'avancement'],
    answer:
      "Suivez l'avancement de votre chantier en temps réel dans \"Mon chantier\". Les photos et mises à jour sont publiées régulièrement.",
  },
  {
    keywords: ['délai', 'livraison', 'date'],
    answer:
      "Les délais de livraison dépendent du programme choisi. Consultez votre responsable CPI ou la section Mon chantier pour les estimations.",
  },
  {
    keywords: ['inscription', 'profil', 'compte', 'modifier'],
    answer:
      'Vous pouvez modifier vos informations personnelles dans la section "Mon profil".',
  },
];

const DEFAULT_REPLY =
  "Je n'ai pas trouvé de réponse précise à votre question. Vous pouvez contacter directement l'équipe CPI via la section Messages de votre espace client.";

const QUICK_REPLIES = ['Mon dossier', 'Financement', 'Documents'];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function findAnswer(text) {
  const lower = text.toLowerCase();
  for (const entry of FAQ) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.answer;
    }
  }
  return DEFAULT_REPLY;
}

const INITIAL_MESSAGES = [
  {
    id: 1,
    from: 'bot',
    text: "Bonjour ! Je suis l'assistant CPI. Comment puis-je vous aider ?",
  },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function ClientFAQChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  // Focus input on open
  useEffect(() => {
    if (open) {
      setHasUnread(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const addMessage = (from, text) => {
    setMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), from, text },
    ]);
  };

  const handleSend = (text) => {
    const msg = (text || input).trim();
    if (!msg) return;
    setInput('');
    addMessage('user', msg);

    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      addMessage('bot', findAnswer(msg));
    }, 800);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-[#1400FF] text-white shadow-lg flex items-center justify-center hover:bg-[#a02020] transition-colors focus:outline-none"
        aria-label="Ouvrir l'assistant CPI"
      >
        {open ? (
          <X className="w-6 h-6" />
        ) : (
          <>
            <MessageCircle className="w-7 h-7" />
            {hasUnread && (
              <span className="absolute top-1 right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
              </span>
            )}
          </>
        )}
      </button>

      {/* Chat panel */}
      <div
        className={`fixed bottom-24 right-6 z-50 w-[300px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          open
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
        style={{ height: '450px' }}
      >
        {/* Header */}
        <div className="bg-[#1400FF] text-white px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-base">
              🏠
            </div>
            <div>
              <p className="font-semibold text-sm leading-none">Assistant CPI 🏠</p>
              <p className="text-xs text-white/70 mt-0.5">Toujours disponible</p>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="text-white/70 hover:text-white transition-colors"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-gray-50">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed shadow-sm ${
                  msg.from === 'user'
                    ? 'bg-[#1400FF] text-white rounded-br-sm'
                    : 'bg-white text-gray-700 rounded-bl-sm border border-gray-100'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {typing && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm flex gap-1 items-center">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-gray-400"
                    style={{
                      animation: `typingBounce 1s ease-in-out ${i * 0.15}s infinite`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Quick replies — show only after first bot message, no user reply yet */}
          {messages.length === 1 && !typing && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_REPLIES.map((qr) => (
                <button
                  key={qr}
                  onClick={() => handleSend(qr)}
                  className="text-xs bg-white border border-[#1400FF]/30 text-[#1400FF] rounded-full px-3 py-1 hover:bg-[#1400FF]/5 transition-colors"
                >
                  {qr}
                </button>
              ))}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="border-t border-gray-100 px-3 py-2 flex gap-2 items-center bg-white shrink-0">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Votre question..."
            className="flex-1 text-sm border border-gray-200 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-[#1400FF]/30 focus:border-[#1400FF]/50"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim()}
            className="w-9 h-9 rounded-full bg-[#1400FF] text-white flex items-center justify-center hover:bg-[#a02020] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
            aria-label="Envoyer"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      <style>{`
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-4px); }
        }
      `}</style>
    </>
  );
}
