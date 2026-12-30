const MAPS_APP_KEY = 'avidity_maps_app';

export function getPreferredMapsApp() {
  try {
    const saved = localStorage.getItem(MAPS_APP_KEY);
    return ['auto', 'apple', 'google', 'waze'].includes(saved) ? saved : 'auto';
  } catch {
    return 'auto';
  }
}

export function setPreferredMapsApp(app) {
  try {
    if (['auto', 'apple', 'google', 'waze'].includes(app)) {
      localStorage.setItem(MAPS_APP_KEY, app);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Returns a maps link respecting the user's preferred app (Auto / Apple / Google / Waze).
 * Auto defaults to Apple Maps on iOS/iPadOS and Google Maps on Desktop/Android.
 */
export function getMapUrl(location, address = '') {
  const query = address ? `${location}, ${address}` : location;
  const encoded = encodeURIComponent(query);
  const pref = getPreferredMapsApp();

  if (pref === 'apple') return `https://maps.apple.com/?q=${encoded}`;
  if (pref === 'google') return `https://www.google.com/maps/search/?api=1&query=${encoded}`;
  if (pref === 'waze') return `https://waze.com/ul?q=${encoded}&navigate=yes`;

  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent);
  return isIOS
    ? `https://maps.apple.com/?q=${encoded}`
    : `https://www.google.com/maps/search/?api=1&query=${encoded}`;
}

/**
 * Builds a single- or multi-recipient SMS link compatible with iOS/macOS Messages and Android.
 */
export function buildSmsUrl(rawPhones, body = '') {
  const list = Array.isArray(rawPhones) ? rawPhones : [rawPhones];
  const unique = [
    ...new Set(
      list
        .map((p) => String(p || '').replace(/[^\d+]/g, ''))
        .filter((p) => p.length >= 7)
    ),
  ];
  if (unique.length === 0) return '';

  const isApple =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod|Macintosh/i.test(navigator.userAgent);

  if (isApple) {
    if (unique.length === 1) {
      return `sms:${unique[0]}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
    }
    return `sms:/open?addresses=${unique.join(',')}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
  }

  return `sms:${unique.join(',')}${body ? `?body=${encodeURIComponent(body)}` : ''}`;
}
