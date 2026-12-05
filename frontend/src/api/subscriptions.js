const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

export async function updateSubscription(entity, subscribed, token) {
  const resource = entity.type === 'Артист' ? 'artists' : 'communities';
  const response = await fetch(`${API_URL}/${resource}/${entity.databaseId}/subscribe`, {
    method: subscribed ? 'POST' : 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error?.message || 'Не удалось изменить подписку');
  return payload.data;
}
