export function logEvent(level, event, fields = {}) {
  // Call with explicit non-sensitive fields only; no headers, body, query or secrets.
  console[level](JSON.stringify({ timestamp: new Date().toISOString(), level, event, ...fields }));
}
