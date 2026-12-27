// Accepts a full URL or a bare host such as "shop.example", which is how hosting
// dashboards usually show it, and returns the origin (or null when it is unusable).
function parseOrigin(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return null;
  const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(text);
  const withScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `${isLocalHost ? 'http' : 'https'}://${text}`;
  try {
    const url = new URL(withScheme);
    return ['http:', 'https:'].includes(url.protocol) ? url.origin : null;
  } catch {
    return null;
  }
}

module.exports = { parseOrigin };
