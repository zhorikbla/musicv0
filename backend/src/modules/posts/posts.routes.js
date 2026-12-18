import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { rateLimit } from '../../middleware/rate-limit.js';
import { postRead } from '../analytics/analytics.controller.js';
import { deleteBookmark, deletePost, deleteReaction, getAuthors, getMyBookmarks, getPostById, getPosts, patchPost, postBookmark, postPost, putReaction } from './posts.controller.js';

export const postsRouter = Router();
postsRouter.get('/posts', optionalAuth, getPosts);
postsRouter.get('/posts/authors', requireAuth, getAuthors);
postsRouter.get('/posts/:id', optionalAuth, getPostById);
postsRouter.post('/posts/:id/read', rateLimit({ windowMs: 60_000, max: 120 }), optionalAuth, postRead);
postsRouter.post('/posts', requireAuth, postPost);
postsRouter.patch('/posts/:id', requireAuth, patchPost);
postsRouter.delete('/posts/:id', requireAuth, deletePost);
postsRouter.put('/posts/:id/reaction', requireAuth, rateLimit({ windowMs: 60_000, max: 60 }), putReaction);
postsRouter.delete('/posts/:id/reaction', requireAuth, deleteReaction);
postsRouter.post('/posts/:id/bookmark', requireAuth, postBookmark);
postsRouter.delete('/posts/:id/bookmark', requireAuth, deleteBookmark);
postsRouter.get('/bookmarks', requireAuth, getMyBookmarks);
