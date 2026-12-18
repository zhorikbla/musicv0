import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { paginationFields } from '../../utils/pagination.js';
import { validate } from '../../utils/validate.js';
import { addBookmark, getPost, listBookmarks, listPosts, removeBookmark } from './posts.service.js';

const postsQuery = z.strictObject({
  ...paginationFields,
  mode: z.enum(['all', 'fan']).default('all'),
  category: z.enum(['NEWS', 'RELEASE', 'ANNOUNCEMENT']).optional(),
});
const bookmarksQuery = z.strictObject(paginationFields);
const postParams = z.object({ id: z.uuid() });

export const postsRouter = Router();

postsRouter.get('/posts', optionalAuth, async (request, response) => {
  response.json(await listPosts(validate(postsQuery, request.query), request.user?.id));
});

postsRouter.get('/posts/:id', optionalAuth, async (request, response) => {
  const { id } = validate(postParams, request.params);
  response.json({ data: await getPost(id, request.user?.id) });
});

postsRouter.get('/bookmarks', requireAuth, async (request, response) => {
  response.json(await listBookmarks(request.user.id, validate(bookmarksQuery, request.query)));
});

postsRouter.post('/posts/:id/bookmark', requireAuth, async (request, response) => {
  const { id } = validate(postParams, request.params);
  await addBookmark(request.user.id, id);
  response.json({ data: { bookmarked: true } });
});

postsRouter.delete('/posts/:id/bookmark', requireAuth, async (request, response) => {
  const { id } = validate(postParams, request.params);
  await removeBookmark(request.user.id, id);
  response.json({ data: { bookmarked: false } });
});
