import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { subscribeArtist, subscribeCommunity, unsubscribeArtist, unsubscribeCommunity } from './subscriptions.controller.js';

export const subscriptionsRouter = Router();

subscriptionsRouter.post('/artists/:id/subscribe', requireAuth, subscribeArtist);
subscriptionsRouter.delete('/artists/:id/subscribe', requireAuth, unsubscribeArtist);
subscriptionsRouter.post('/communities/:id/subscribe', requireAuth, subscribeCommunity);
subscriptionsRouter.delete('/communities/:id/subscribe', requireAuth, unsubscribeCommunity);
