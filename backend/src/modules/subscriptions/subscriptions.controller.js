import { setArtistSubscription, setCommunitySubscription } from './subscriptions.service.js';

export async function subscribeArtist(request, response) {
  await setArtistSubscription(request.user.id, request.params.id, true);
  response.status(201).json({ data: { subscribed: true } });
}

export async function unsubscribeArtist(request, response) {
  await setArtistSubscription(request.user.id, request.params.id, false);
  response.json({ data: { subscribed: false } });
}

export async function subscribeCommunity(request, response) {
  await setCommunitySubscription(request.user.id, request.params.id, true);
  response.status(201).json({ data: { subscribed: true } });
}

export async function unsubscribeCommunity(request, response) {
  await setCommunitySubscription(request.user.id, request.params.id, false);
  response.json({ data: { subscribed: false } });
}
