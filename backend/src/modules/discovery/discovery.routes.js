import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { getChartByType, listCharts, listNotifications, readAllNotifications, readNotification, searchAll } from './discovery.controller.js';

export const discoveryRouter = Router();
discoveryRouter.get('/search', searchAll);
discoveryRouter.get('/charts', listCharts);
discoveryRouter.get('/charts/:type', getChartByType);
discoveryRouter.get('/notifications', requireAuth, listNotifications);
discoveryRouter.patch('/notifications/read-all', requireAuth, readAllNotifications);
discoveryRouter.patch('/notifications/:id/read', requireAuth, readNotification);
