import { useState, useEffect, useCallback, createContext, useContext, useRef } from "react";
import { X, Download, CheckCircle2 } from "lucide-react";

/* ─── constants ─────────────────────────────────────────────── */
const DISMISS_KEY = "cpi_pwa_dismissed_at";
const DISMISS_DURATION_DAYS = 7;

/* ─── helpers ────────────────────────────────────────────────── */
function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function wasDismissedRecently() {
  const ts = localStorage.getItem(DISMISS_KEY);
  if (!ts) return false;
  const days = (Date.now() - parseInt(ts, 10)) / 86400000;
  return days < DISMISS_DURATION_DAYS;
}

/* ─── context ─────────────────────────────────────────────────
   Expose useInstallPrompt() hook so other components can trigger
   install without rendering the banner.
────────────────────────────────────────────────────────────── */
const InstallContext = createContext(null);

export function useInstallPrompt() {
  const ctx = useContext(InstallContext);
  if (!ctx) {
    // Provide a safe no-op if used outside the provider
    return { canInstall: false, install: async () => {}, dismiss: () => {} };
  }
  return ctx;
}

/* ─── provider + banner ─────────────────────────────────────── */

/**
 * PWAInstallPrompt
 *
 * Wrap your app (or layout) with this component to get:
 *  1. A dismissible bottom banner for install prompting
 *  2. `useInstallPrompt()` hook available to any child
 *
 * It renders its children AND the banner overlay.
 */
export default function PWAInstallPrompt({ children }) {
  const deferredPromptRef = useRef(null);
  const [canInstall, setCanInstall] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [outcome, setOutcome] = useState(null); // "accepted" | "dismissed" | null

  // Listen for the browser's install prompt event
  useEffect(() => {
    if (isStandalone()) {
      setInstalled(true);
      return;
    }

    const handler = (e) => {
      e.preventDefault();
      deferredPromptRef.current = e;
      setCanInstall(true);

      // Only show the banner if not dismissed recently
      if (!wasDismissedRecently()) {
        setShowBanner(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handler);

    // If already installed via appinstalled event
    const installedHandler = () => {
      setInstalled(true);
      setShowBanner(false);
      setCanInstall(false);
      deferredPromptRef.current = null;
    };
    window.addEventListener("appinstalled", installedHandler);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", installedHandler);
    };
  }, []);

  /** Trigger the native install prompt */
  const install = useCallback(async () => {
    const prompt = deferredPromptRef.current;
    if (!prompt) return;

    prompt.prompt();
    const { outcome: result } = await prompt.userChoice;
    setOutcome(result);
    deferredPromptRef.current = null;
    setCanInstall(false);

    if (result === "accepted") {
      setInstalled(true);
      setShowBanner(false);
    } else {
      // User dismissed the native prompt — hide our banner too
      setShowBanner(false);
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    }
  }, []);

  /** Dismiss the banner for 7 days */
  const dismiss = useCallback(() => {
    setShowBanner(false);
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  }, []);

  const contextValue = { canInstall, install, dismiss };

  return (
    <InstallContext.Provider value={contextValue}>
      {children}

      {/* Already installed state (standalone mode) */}
      {installed && !isStandalone() && outcome === "accepted" && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-green-600 text-white text-sm px-4 py-2.5 rounded-full shadow-lg animate-fade-in">
          <CheckCircle2 className="w-4 h-4" />
          Application installée avec succès !
        </div>
      )}

      {/* Install banner */}
      {showBanner && !installed && (
        <PWABanner onInstall={install} onDismiss={dismiss} />
      )}
    </InstallContext.Provider>
  );
}

/* ─── banner UI ──────────────────────────────────────────────── */
function PWABanner({ onInstall, onDismiss }) {
  const [visible, setVisible] = useState(false);

  // Animate in on mount
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(onDismiss, 300);
  };

  const handleInstall = () => {
    setVisible(false);
    setTimeout(onInstall, 150);
  };

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-50 transition-transform duration-300 ease-out ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      role="banner"
      aria-label="Installer l'application"
    >
      <div className="mx-auto max-w-lg mb-4 px-4">
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-4 flex items-center gap-4">
          {/* App icon */}
          <div className="w-12 h-12 rounded-xl bg-[#1400FF] flex items-center justify-center text-2xl flex-shrink-0 shadow-sm">
            🏠
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-900 text-sm leading-snug">
              Installez CPI Immobilier sur votre écran d'accueil
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              Accédez à votre dossier rapidement, même sans connexion.
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2 flex-shrink-0">
            <button
              onClick={handleInstall}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1400FF] text-white text-xs font-semibold hover:bg-[#0E00CC] transition-colors shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Installer
            </button>
            <button
              onClick={handleDismiss}
              className="text-xs text-gray-400 hover:text-gray-600 text-center transition-colors"
            >
              Plus tard
            </button>
          </div>

          {/* Close button */}
          <button
            onClick={handleDismiss}
            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Fermer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── standalone-only export ─────────────────────────────────── */

/**
 * AlreadyInstalledBadge — small indicator shown when running in standalone mode.
 * Useful for debugging or confirming PWA context.
 */
export function AlreadyInstalledBadge() {
  if (!isStandalone()) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
      <CheckCircle2 className="w-3 h-3" />
      Déjà installé
    </span>
  );
}
