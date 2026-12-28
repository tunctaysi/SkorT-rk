export type NotificationSupportStatus = 'unsupported' | 'ios-needs-install' | 'default' | 'granted' | 'denied';

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

export function isIosSafariWithoutPush(): boolean {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return isIos && !isStandalone && !('Notification' in window);
}

export function getNotificationStatus(): NotificationSupportStatus {
  if (typeof window === 'undefined') return 'unsupported';
  if (isIosSafariWithoutPush()) return 'ios-needs-install';
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationSupportStatus> {
  if (typeof window === 'undefined') return 'unsupported';
  if (isIosSafariWithoutPush()) return 'ios-needs-install';
  if (!('Notification' in window)) return 'unsupported';
  try {
    const res = await Notification.requestPermission();
    if (res === 'granted') {
      try {
        new Notification('GoleBak Bildirimleri Açık', {
          body: isMobileDevice()
            ? 'Canlı gol ve önemli maç bildirimleri mobil cihazınıza ulaşacak.'
            : 'Canlı gol ve önemli maç bildirimleri masaüstünüze ulaşacak.',
          tag: 'golebak-welcome',
        });
      } catch {
        // Ignore if browser restricts direct Notification constructor
      }
    }
    return res;
  } catch {
    return getNotificationStatus();
  }
}

export function sendAppNotification(title: string, body: string, tag?: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      tag: tag ?? `golebak-${Date.now()}`,
    });
  } catch {
    // Some mobile browsers require ServiceWorkerRegistration.showNotification
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.showNotification(title, { body, tag }).catch(() => {});
        })
        .catch(() => {});
    }
  }
}
