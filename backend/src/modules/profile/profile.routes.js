import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { getMyProfile, patchMyProfile, patchPassword, patchTheme } from './profile.controller.js';

export const profileRouter = Router();
profileRouter.use(requireAuth);
profileRouter.get('/', getMyProfile);
profileRouter.patch('/', patchMyProfile);
profileRouter.patch('/theme', patchTheme);
profileRouter.patch('/password', patchPassword);
