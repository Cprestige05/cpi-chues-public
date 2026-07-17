import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { MapPin, Phone, Mail, ExternalLink, Clock } from 'lucide-react';
import pb from '@/lib/pocketbaseClient.js';

const BYPASS_PATHS = ['/connexion', '/forgot-password', '/reset-password'];

const BURGUNDY = '#8B1A1A';
const GOLD     = '#C8A96E';
const DARK     = '#1C0A10';

// Mettre à false pour lancer le site officiellement
const COMING_SOON = false;

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export function useMaintenanceMode() {
  const [isMaintenanceMode, setIsMaintenanceMode] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const record = await pb
        .collection('app_settings')
        .getFirstListItem('key = "maintenance_mode"', { $autoCancel: false });
      setIsMaintenanceMode(record?.value === 'true');
    } catch {
      setIsMaintenanceMode(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const toggleMaintenance = useCallback(async (enabled) => {
    const value = enabled ? 'true' : 'false';
    try {
      let existing = null;
      try {
        existing = await pb
          .collection('app_settings')
          .getFirstListItem('key = "maintenance_mode"', { $autoCancel: false });
      } catch {
        // record does not exist yet
      }

      if (existing) {
        await pb.collection('app_settings').update(existing.id, { value });
      } else {
        await pb.collection('app_settings').create({ key: 'maintenance_mode', value });
      }
      setIsMaintenanceMode(enabled);
    } catch (err) {
      console.error('toggleMaintenance error:', err);
      throw err;
    }
  }, []);

  return { isMaintenanceMode, toggleMaintenance };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function MaintenanceMode({ children }) {
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [loading, setLoading] = useState(true);
  const { pathname } = useLocation();
  const isBypassPath = BYPASS_PATHS.some(p => pathname.startsWith(p));

  const isSuperAdmin = () => {
    try {
      const model = pb.authStore.model;
      return model?.role === 'superadmin' || model?.isSuperAdmin === true;
    } catch {
      return false;
    }
  };

  const fetchSettings = useCallback(async () => {
    try {
      const modeRecord = await pb
        .collection('app_settings')
        .getFirstListItem('key = "maintenance_mode"', { $autoCancel: false });
      setIsMaintenance(modeRecord?.value === 'true');
    } catch {
      setIsMaintenance(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
    const interval = setInterval(fetchSettings, 60_000);
    return () => clearInterval(interval);
  }, [fetchSettings]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-8 h-8 rounded-full border-4 border-[#C8A96E] border-t-transparent animate-spin" />
      </div>
    );
  }

  if ((COMING_SOON || isMaintenance) && !isSuperAdmin() && !isBypassPath) {
    return <MaintenanceScreen />;
  }

  return <>{children}</>;
}

// ---------------------------------------------------------------------------
// Coming Soon Screen UI
// ---------------------------------------------------------------------------
function MaintenanceScreen() {
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: DARK, fontFamily: "'DM Sans', system-ui, sans-serif" }}
    >
      {/* Gold accent line top */}
      <div style={{ height: 3, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16">

        {/* Logo */}
        <div className="mb-10 text-center">
          <div className="flex items-center justify-center gap-3 mb-2">
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              background: '#fff',
              border: `2px solid rgba(200,169,110,0.4)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden', flexShrink: 0,
            }}>
              <img
                src="/logos/cpi.webp"
                alt="CPI Immobilier"
                style={{ width: 44, height: 44, objectFit: 'contain' }}
              />
            </div>
            <div className="text-left">
              <p style={{ color: GOLD, fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '1.6rem', fontWeight: 700, lineHeight: 1, letterSpacing: '0.04em' }}>
                CPI - CHUES
              </p>
              <p style={{ color: 'rgba(200,169,110,0.55)', fontSize: '0.65rem', letterSpacing: '0.22em', textTransform: 'uppercase', marginTop: 2 }}>
                Pour les enseignants du Sénégal
              </p>
            </div>
          </div>
        </div>

        {/* Badge */}
        <div
          className="flex items-center gap-2 px-4 py-1.5 rounded-full mb-8"
          style={{ border: `1px solid rgba(200,169,110,0.35)`, background: 'rgba(200,169,110,0.08)' }}
        >
          <Clock size={13} style={{ color: GOLD }} />
          <span style={{ color: GOLD, fontSize: '0.72rem', letterSpacing: '0.15em', textTransform: 'uppercase', fontWeight: 600 }}>
            Lancement imminent
          </span>
        </div>

        {/* Title */}
        <h1
          className="text-center mb-5"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#fff', fontSize: 'clamp(1.9rem, 5vw, 3rem)', fontWeight: 600, lineHeight: 1.2, maxWidth: 560 }}
        >
          Plateforme en cours de déploiement —<br />
          <span style={{ color: GOLD }}>bientôt disponible</span>
        </h1>

        {/* Subtitle */}
        <p
          className="text-center mb-10"
          style={{ color: 'rgba(255,255,255,0.55)', fontSize: '1rem', lineHeight: 1.7, maxWidth: 480 }}
        >
          La plateforme CPI & CHUES sera bientôt disponible. En attendant,
          découvrez nos programmes en cours et contactez-nous directement.
        </p>

        {/* CTA button */}
        <a
          href="https://cpi.sn/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-8 py-4 rounded-xl transition-all duration-200 mb-14"
          style={{
            background: BURGUNDY,
            color: '#fff',
            fontWeight: 600,
            fontSize: '0.95rem',
            letterSpacing: '0.02em',
            textDecoration: 'none',
            boxShadow: `0 4px 22px rgba(139,26,26,0.45)`,
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#a31f1f'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = BURGUNDY; e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          Visiter le site officiel CPI
          <ExternalLink size={16} />
        </a>

        {/* Contact section */}
        <div
          className="w-full max-w-xl rounded-2xl px-6 py-7"
          style={{ border: `1px solid rgba(200,169,110,0.18)`, background: 'rgba(255,255,255,0.04)' }}
        >
          <p
            className="text-center mb-5"
            style={{ color: GOLD, fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '1.15rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}
          >
            Nous contacter
          </p>

          <div className="flex flex-col gap-4">
            {/* Adresse */}
            <div className="flex items-start gap-3">
              <MapPin size={16} style={{ color: GOLD, marginTop: 3, flexShrink: 0 }} />
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                Ngor, Lot N°8 à côté de la station Shell<br />
                Dakar, Sénégal
              </p>
            </div>

            {/* Téléphones */}
            <div className="flex items-start gap-3">
              <Phone size={16} style={{ color: GOLD, marginTop: 3, flexShrink: 0 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {['+221 33 820 25 07', '+221 33 842 60 17'].map(tel => (
                  <a key={tel} href={`tel:${tel.replace(/\s/g, '')}`}
                    style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.88rem', textDecoration: 'none' }}
                    onMouseEnter={e => e.currentTarget.style.color = GOLD}
                    onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.7)'}
                  >{tel}</a>
                ))}
                <a href="tel:+221776649400"
                  style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.88rem', textDecoration: 'none' }}
                  onMouseEnter={e => e.currentTarget.style.color = GOLD}
                  onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.7)'}
                >
                  +221 77 664 94 00 <span style={{ color: GOLD, fontSize: '0.78rem' }}>(WhatsApp)</span>
                </a>
              </div>
            </div>

            {/* Emails */}
            <div className="flex items-start gap-3">
              <Mail size={16} style={{ color: GOLD, marginTop: 3, flexShrink: 0 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {['contact@cpi-chues.com', 'contact@cpi.sn'].map(email => (
                  <a key={email} href={`mailto:${email}`}
                    style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.88rem', textDecoration: 'none' }}
                    onMouseEnter={e => e.currentTarget.style.color = GOLD}
                    onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.7)'}
                  >{email}</a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gold accent line bottom */}
      <div style={{ height: 3, background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }} />
    </div>
  );
}
