export function logEvent(level, event, fields = {}) {
  const line = JSON.stringify({ timestamp: new Date().toISOString(), level, event, ...fields });
  console[level](line);
}
