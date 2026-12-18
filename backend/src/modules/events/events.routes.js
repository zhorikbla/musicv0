import { Router } from 'express';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { deleteAttendance, deleteEventSubscription, getEventBySlug, getEvents, getOptions, patchEvent, postEvent, postEventSubscription, putAttendance } from './events.controller.js';

export const eventsRouter = Router();
eventsRouter.get('/events', optionalAuth, getEvents);
eventsRouter.get('/events/options', requireAuth, getOptions);
eventsRouter.get('/events/:slug', optionalAuth, getEventBySlug);
eventsRouter.post('/events', requireAuth, postEvent);
eventsRouter.patch('/events/:id', requireAuth, patchEvent);
eventsRouter.put('/events/:id/attendance', requireAuth, putAttendance);
eventsRouter.delete('/events/:id/attendance', requireAuth, deleteAttendance);
eventsRouter.post('/events/:id/subscribe', requireAuth, postEventSubscription);
eventsRouter.delete('/events/:id/subscribe', requireAuth, deleteEventSubscription);
