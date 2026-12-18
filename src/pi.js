// Pi Network SDK integration.
//
// • Inside Pi Browser we lazy-load https://sdk.minepi.com/pi-sdk.js, call
//   Pi.init({ version: "2.0", sandbox }) and Pi.authenticate([...]).
// • Payments go through Pi.createPayment() with the standard server approval
//   → server completion handshake (/api/pi/approve, /api/pi/complete).
// • Everywhere else (desktop demo, PiNet review) the app runs in
//   "Demo Pioneer Mode": the exact same UI and flows with a simulated wallet,
//   so judges can test posting, proof submission and approval end-to-end.

const PI_SDK_URL = 'https://sdk.minepi.com/pi-sdk.js';
export const PI_SANDBOX = String(import.meta.env.VITE_PI_SANDBOX ?? 'true') !== 'false';

let sdkPromise = null;
let initialized = false;

/** True when running inside Pi Browser or the Pi Developer Sandbox iframe. */
export function isPiBrowser() {
  if (typeof navigator === 'undefined') return false;
  if (/PiBrowser/i.test(navigator.userAgent || '')) return true;
  if (typeof window !== 'undefined' && window.self !== window.top) return true;
  if (typeof document !== 'undefined' && /minepi\.com/i.test(document.referrer || '')) return true;
  return false;
}

/** Injects the Pi SDK script tag once and resolves when window.Pi exists. */
export function loadPiSdk() {
  if (typeof window !== 'undefined' && window.Pi) return Promise.resolve(window.Pi);
  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = PI_SDK_URL;
    script.async = true;
    script.onload = () => {
      if (window.Pi) resolve(window.Pi);
      else reject(new Error('Pi SDK loaded but window.Pi is unavailable.'));
    };
    script.onerror = () => reject(new Error('Failed to load the Pi SDK script.'));
    document.head.appendChild(script);
  });
  return sdkPromise;
}

export async function initPi() {
  const Pi = await loadPiSdk();
  if (!initialized) {
    Pi.init({ version: '2.0', sandbox: PI_SANDBOX });
    initialized = true;
  }
  return Pi;
}

/**
 * Authenticate the Pioneer. Returns { accessToken, user: { uid, username } }.
 * `onIncompletePaymentFound` is forwarded to the SDK so any half-finished
 * payment in the user's wallet can be resolved by the server.
 */
export async function authenticatePi(onIncompletePaymentFound) {
  const Pi = await initPi();
  const auth = await Pi.authenticate(['username', 'payments'], onIncompletePaymentFound);
  if (!auth || !auth.user) throw new Error('Pi authentication was cancelled.');
  return auth;
}

/**
 * Create a Pi payment for the escrow. The Pi Browser shows its native payment
 * sheet; our callbacks drive the server approval/completion handshake.
 */
export async function createPiPayment({ amount, memo, metadata, onReadyForServerApproval, onReadyForServerCompletion, onCancel, onError }) {
  const Pi = await initPi();
  return Pi.createPayment(
    {
      amount: Number(amount),
      memo: String(memo).slice(0, 100),
      metadata: metadata || {},
    },
    { onReadyForServerApproval, onReadyForServerCompletion, onCancel, onError }
  );
}
