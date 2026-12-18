import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { getCommunities, getCommunityBySlug, getMyCommunityRequestList, patchOwnCommunity, submitCommunityRequest } from './communities.controller.js';

export const communitiesRouter = Router();
communitiesRouter.get('/communities', getCommunities);
communitiesRouter.get('/communities/:slug', optionalAuth, getCommunityBySlug);
communitiesRouter.post('/community-requests', requireAuth, submitCommunityRequest);
communitiesRouter.get('/community-requests/me', requireAuth, getMyCommunityRequestList);
communitiesRouter.patch('/communities/me', requireAuth, patchOwnCommunity);
