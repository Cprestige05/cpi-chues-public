
import pb from '@/lib/pocketbaseClient.js';

export const urlBase64ToUint8Array = (base64String) => {
  try {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  } catch (error) {
    console.warn('Failed to convert base64 VAPID key:', error);
    return new Uint8Array();
  }
};

export const subscribeToPush = async (userId) => {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.warn('Push notifications are not supported by this browser.');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('Push notification permission denied.');
      return;
    }

    const registration = await navigator.serviceWorker.ready;
    
    const VAPID_PUBLIC_KEY = 'BBYYzKtN1mgyAwYoorR8pueB6KQLHhou_bN9Hq3I6Ug3yWuApFknqUECZiDqeeZOE3BPmhlvytRkIcLGX1OZIF0';
    
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
    });

    await pb.collection('users').update(userId, {
      push_subscription: JSON.stringify(subscription)
    }, { $autoCancel: false });
    
  } catch (error) {
    console.warn('Failed to subscribe to push notifications:', error);
  }
};
