/**
 * Normalizes image URLs to prevent ERR_CONNECTION_REFUSED caused by hardcoded localhost ports.
 * Replaces hardcoded `http://localhost:8080` or `http://localhost:8081` (or 127.0.0.1 variants)
 * with relative `/` paths so Vite proxy or browser relative routing resolves them seamlessly.
 *
 * @param {string} url
 * @returns {string}
 */
export const getCleanImageUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  return url.replace(/^http:\/\/(localhost|127\.0\.0\.1):(8080|8081)/i, '');
};
