import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { getArtistBySlug, getArtists, getMyVerificationRequests, submitVerification } from './artists.controller.js';

export const artistsRouter = Router();
artistsRouter.get('/artists', getArtists);
artistsRouter.get('/artists/:slug', optionalAuth, getArtistBySlug);
artistsRouter.post('/artist-verifications', requireAuth, submitVerification);
artistsRouter.get('/artist-verifications/me', requireAuth, getMyVerificationRequests);
