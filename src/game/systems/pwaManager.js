/**
 * pwaManager.js
 * Manages production Service Worker registration, update notifications,
 * and pure testable cache-policy helpers (matching public/sw.js).
 */

/**
 * Pure cache-eligibility rule mirrored by public/sw.js.
 * Prevents caching non-GET requests, cross-origin URLs, blob:/data: private photos,
 * or .json backup files.
 */
export function shouldCacheUrl(rawUrl, origin = 'https://example.com', method = 'GET') {
  if (String(method).toUpperCase() !== 'GET') return false;
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;

  let url;
  try {
    url = new URL(rawUrl, origin);
  } catch {
    return false;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  if (url.origin !== origin) return false;
  if (url.pathname.toLowerCase().endsWith('.json')) return false;

  return true;
}

/**
 * Pure strategy lookup matching public/sw.js:
 * - 'network-first' for HTML navigation (prevents stale deploys)
 * - 'cache-first' for hashed /assets/* build chunks
 * - 'stale-while-revalidate' for icons & manifest
 */
export function getCacheStrategy(rawUrl, { isNavigation = false, origin = 'https://example.com' } = {}) {
  if (!shouldCacheUrl(rawUrl, origin, 'GET')) return 'bypass';
  const url = new URL(rawUrl, origin);

  if (isNavigation || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
    return 'network-first';
  }
  if (url.pathname.includes('/assets/')) {
    return 'cache-first';
  }
  return 'stale-while-revalidate';
}

/**
 * Resolves Vite base path consistently for root-domain and subpath hosting.
 */
export function resolveDeployBasePath(envBase) {
  if (!envBase || typeof envBase !== 'string') return './';
  const trimmed = envBase.trim();
  if (!trimmed || trimmed === './') return './';
  if (trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

/**
 * Registers the production Service Worker safely without interfering with Vite dev HMR.
 * Invokes onUpdateReady(applyUpdate) when a newer build is ready to activate.
 */
export function registerServiceWorker({ onUpdateReady } = {}) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  // Only register in production builds and never on localhost / 127.0.0.1
  const isProd = Boolean(import.meta.env && import.meta.env.PROD);
  if (!isProd) return;
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((registration) => {
        const notifyWaiting = (worker) => {
          if (!worker || typeof onUpdateReady !== 'function') return;
          onUpdateReady(() => {
            worker.postMessage({ type: 'SKIP_WAITING' });
          });
        };

        if (registration.waiting && navigator.serviceWorker.controller) {
          notifyWaiting(registration.waiting);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              notifyWaiting(installing);
            }
          });
        });

        let refreshing = false;
        const hadController = Boolean(navigator.serviceWorker.controller);
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (refreshing || !hadController) return;
          refreshing = true;
          window.location.reload();
        });
      })
      .catch(() => {
        // Fail silently if browser blocks SW (e.g. private browsing / non-HTTPS context)
      });
  });
}
