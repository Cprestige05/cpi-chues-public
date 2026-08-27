
import React, { useState, useEffect, useCallback } from 'react';
import { Bell, BellOff, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { urlBase64ToUint8Array } from '@/hooks/usePushNotifications.js';

const API_BASE = '/hcgi/api';
const LS_KEY = 'cpi_push_subscribed';

// ─── Component ────────────────────────────────────────────────────────────────

const PushNotificationManager = () => {
  const { currentUser } = useAuth();

  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState('default'); // 'default' | 'granted' | 'denied'
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [swRegistration, setSwRegistration] = useState(null);
  const [vapidKey, setVapidKey] = useState(null);

  // ── Boot: check browser support + register SW + fetch VAPID key ──────────

  useEffect(() => {
    const boot = async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        setSupported(false);
        return;
      }
      setSupported(true);
      setPermission(Notification.permission);

      // Check if already subscribed (persisted in localStorage)
      const stored = localStorage.getItem(LS_KEY);
      if (stored === 'true' && Notification.permission === 'granted') {
        setSubscribed(true);
      }

      // Register / retrieve service worker
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        setSwRegistration(reg);

        // If permission already granted, verify subscription still live
        if (Notification.permission === 'granted') {
          const existing = await reg.pushManager.getSubscription();
          if (existing) {
            setSubscribed(true);
            localStorage.setItem(LS_KEY, 'true');
          } else {
            setSubscribed(false);
            localStorage.removeItem(LS_KEY);
          }
        }
      } catch (err) {
        console.warn('[PushNotificationManager] SW registration failed:', err);
      }

      // Fetch VAPID public key from API
      try {
        const res = await fetch(`${API_BASE}/push/vapid-public-key`);
        if (res.ok) {
          const { publicKey } = await res.json();
          setVapidKey(publicKey);
        }
      } catch (err) {
        console.warn('[PushNotificationManager] Failed to fetch VAPID key:', err);
      }
    };

    boot();
  }, []);

  // ── Subscribe handler ─────────────────────────────────────────────────────

  const handleSubscribe = useCallback(async () => {
    if (!swRegistration || !vapidKey || !currentUser) return;
    setLoading(true);
    setError(null);

    try {
      // Request permission
      const perm = await Notification.requestPermission();
      setPermission(perm);

      if (perm !== 'granted') {
        setError('Permission refusée. Veuillez autoriser les notifications dans les paramètres du navigateur.');
        setLoading(false);
        return;
      }

      // Subscribe via Push API
      const subscription = await swRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      // Send subscription to server
      const res = await fetch(`${API_BASE}/push/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription,
          userId: currentUser.id,
          role: currentUser.role,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erreur lors de l\'enregistrement');
      }

      setSubscribed(true);
      localStorage.setItem(LS_KEY, 'true');
    } catch (err) {
      console.warn('[PushNotificationManager] Subscribe failed:', err);
      setError(err.message || 'Impossible d\'activer les notifications');
    } finally {
      setLoading(false);
    }
  }, [swRegistration, vapidKey, currentUser]);

  // ── Unsubscribe handler ───────────────────────────────────────────────────

  const handleUnsubscribe = useCallback(async () => {
    if (!swRegistration) return;
    setLoading(true);
    setError(null);

    try {
      const existing = await swRegistration.pushManager.getSubscription();
      if (existing) {
        await existing.unsubscribe();
      }
      setSubscribed(false);
      localStorage.removeItem(LS_KEY);
    } catch (err) {
      console.warn('[PushNotificationManager] Unsubscribe failed:', err);
      setError('Impossible de désactiver les notifications');
    } finally {
      setLoading(false);
    }
  }, [swRegistration]);

  // ── Render ────────────────────────────────────────────────────────────────

  if (!supported) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <BellOff size={16} />
        <span>Notifications push non supportées par ce navigateur</span>
      </div>
    );
  }

  if (permission === 'denied') {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <BellOff size={16} className="text-red-400" />
        <span>Notifications bloquées — veuillez les autoriser dans les paramètres du navigateur</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {subscribed ? (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-green-700">
            <CheckCircle2 size={16} className="text-green-600" />
            Notifications activées ✓
          </div>
          <button
            onClick={handleUnsubscribe}
            disabled={loading}
            className="text-xs text-muted-foreground hover:text-red-600 underline transition-colors disabled:opacity-50"
          >
            {loading ? 'Désactivation…' : 'Désactiver'}
          </button>
        </div>
      ) : (
        <Button
          onClick={handleSubscribe}
          disabled={loading || !vapidKey}
          variant="outline"
          size="sm"
          className="gap-2 border-[#D38918]/50 text-[#1400FF] hover:bg-[#D38918]/10 hover:border-[#D38918] w-fit"
        >
          {loading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Bell size={15} className="text-[#D38918]" />
          )}
          {loading ? 'Activation…' : 'Activer les notifications'}
        </Button>
      )}
      {error && (
        <p className="text-xs text-red-600 mt-1">{error}</p>
      )}
    </div>
  );
};

export default PushNotificationManager;
