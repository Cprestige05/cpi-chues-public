import React, { useState, useEffect } from 'react';

const NetworkOfflineBanner = () => {
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline  = () => setOffline(false);

    window.addEventListener('offline', goOffline);
    window.addEventListener('online',  goOnline);

    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online',  goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <>
      <style>{`
        @keyframes slideDownBanner {
          from { transform: translateY(-100%); opacity: 0; }
          to   { transform: translateY(0);     opacity: 1; }
        }
        .offline-banner {
          animation: slideDownBanner 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>
      <div
        className="offline-banner fixed top-0 left-0 right-0 z-[100] flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-amber-900 bg-amber-400 border-b border-amber-500 shadow-md"
        role="alert"
      >
        <span>⚠️</span>
        <span>Connexion Internet perdue — certaines données peuvent ne pas être à jour.</span>
      </div>
    </>
  );
};

export default NetworkOfflineBanner;
