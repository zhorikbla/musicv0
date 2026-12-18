import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { parseInput as validate } from '../../utils/validation.js';
import { importRssSource } from './rss.service.js';

const sourceParams = z.object({ id: z.uuid() });
export const rssRouter = Router();

rssRouter.post('/admin/rss/sources/:id/import', requireAuth, async (request, response) => {
  const { id } = validate(sourceParams, request.params);
  const data = await importRssSource(id, request.user, response.locals.requestId);
  response.json({ data });
});
