import { getCharts, getNotifications, markAllNotificationsRead, markNotificationRead, search } from './discovery.service.js';

export async function searchAll(request, response) { response.json({ data: await search(request.query) }); }
export async function listCharts(request, response) { response.json({ data: await getCharts() }); }
export async function getChartByType(request, response) { response.json({ data: await getCharts(request.params.type) }); }
export async function listNotifications(request, response) { response.json({ data: await getNotifications(request.user.id) }); }
export async function readNotification(request, response) { await markNotificationRead(request.user.id, request.params.id); response.json({ data: { read: true } }); }
export async function readAllNotifications(request, response) { await markAllNotificationsRead(request.user.id); response.json({ data: { read: true } }); }
